from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models import Item, User
from app.schemas import ItemCreate, ItemOut, ItemUpdate, normalize_season
import uuid

from fastapi import File, UploadFile
from fastapi.responses import FileResponse

from app import images

router = APIRouter(prefix="/items", tags=["items"])


def get_owned_item(db: Session, item_id: int, user: User) -> Item:
    item = db.scalar(
        select(Item).where(Item.id == item_id, Item.user_id == user.id)
    )
    if item is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Item not found")
    return item


@router.post("", response_model=ItemOut, status_code=status.HTTP_201_CREATED)
def create_item(
    payload: ItemCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    item = Item(**payload.model_dump(), user_id=user.id)
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@router.get("", response_model=list[ItemOut])
def list_items(
    category: str | None = None,
    color: str | None = None,
    season: str | None = None,
    q: str | None = Query(default=None, max_length=100),
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    stmt = select(Item).where(Item.user_id == user.id)
    if category:
        stmt = stmt.where(Item.category == category.strip().lower())
    if color:
        stmt = stmt.where(Item.color == color.strip().lower())
    if season:
        stmt = stmt.where(Item.season == normalize_season(season))
    if q:
        stmt = stmt.where(Item.name.ilike(f"%{q}%"))
    stmt = stmt.order_by(Item.created_at.desc()).limit(limit).offset(offset)
    return db.scalars(stmt).all()


@router.get("/{item_id}", response_model=ItemOut)
def get_item(
    item_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    return get_owned_item(db, item_id, user)


@router.patch("/{item_id}", response_model=ItemOut)
def update_item(
    item_id: int,
    payload: ItemUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    item = get_owned_item(db, item_id, user)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(item, field, value)
    db.commit()
    db.refresh(item)
    return item


@router.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_item(
    item_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    item = get_owned_item(db, item_id, user)
    db.delete(item)
    db.commit()
    
    
    
@router.put("/{item_id}/image", response_model=ItemOut)
def upload_image(
    item_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    item = get_owned_item(db, item_id, user)

    data = file.file.read(images.MAX_BYTES + 1)
    if len(data) > images.MAX_BYTES:
        raise HTTPException(status.HTTP_413_REQUEST_ENTITY_TOO_LARGE, "Image too large (5 MB max)")

    clean = images.process_image(data)

    images.UPLOAD_DIR.mkdir(exist_ok=True)
    filename = f"{uuid.uuid4().hex}.jpg"
    (images.UPLOAD_DIR / filename).write_bytes(clean)

    if item.image_path:
        (images.UPLOAD_DIR / item.image_path).unlink(missing_ok=True)

    item.image_path = filename
    db.commit()
    db.refresh(item)
    return item


@router.get("/{item_id}/image")
def get_image(
    item_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    item = get_owned_item(db, item_id, user)
    if not item.image_path:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "No image for this item")
    return FileResponse(images.UPLOAD_DIR / item.image_path, media_type="image/jpeg")