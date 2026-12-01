from fastapi import FastAPI
from app.routers import auth
from app import models
from app.database import Base, engine
from app.routers import auth, items

Base.metadata.create_all(bind=engine)
app = FastAPI(title="MyWardrobe API")
app.include_router(auth.router)
app.include_router(items.router)


@app.get("/health")
def health():
    return {"status": "ok"}