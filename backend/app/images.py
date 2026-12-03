import io
from pathlib import Path

from fastapi import HTTPException, status
from PIL import Image, ImageOps, UnidentifiedImageError

UPLOAD_DIR = Path("uploads")
MAX_BYTES = 5 * 1024 * 1024
MAX_DIMENSION = 1600
ALLOWED_FORMATS = {"JPEG", "PNG", "WEBP"}

Image.MAX_IMAGE_PIXELS = 25_000_000  # Pillow raises DecompressionBombError past 2x this


def process_image(data: bytes) -> bytes:
    """Validate by actual content, then re-encode as a clean JPEG."""
    try:
        with Image.open(io.BytesIO(data)) as img:
            if img.format not in ALLOWED_FORMATS:
                raise HTTPException(
                    status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
                    "Only JPEG, PNG, or WEBP images are allowed",
                )
            img = ImageOps.exif_transpose(img)  # apply rotation before metadata is dropped
            img.thumbnail((MAX_DIMENSION, MAX_DIMENSION))
            out = io.BytesIO()
            img.convert("RGB").save(out, format="JPEG", quality=85)  # no exif= means no metadata
            return out.getvalue()
    except (UnidentifiedImageError, Image.DecompressionBombError, OSError):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Invalid or unreadable image")