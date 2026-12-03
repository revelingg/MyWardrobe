from datetime import datetime
from typing import Annotated, Literal

from pydantic import BaseModel, BeforeValidator, ConfigDict, EmailStr, Field, computed_field, field_validator


#helpers

def _normalize(value):
    return value.strip().lower() if isinstance(value, str) else value


Normalized = Annotated[str, BeforeValidator(_normalize)]


SEASON_ALIASES = {
    "autumn": "fall",
    "autumn/winter": "fall/winter",
    "ss": "spring/summer",
    "fw": "fall/winter",
    "aw": "fall/winter",
}


def normalize_season(value):
    if not isinstance(value, str):
        return value
    # lowercase, and tidy spacing around slashes: "Spring / Summer" -> "spring/summer"
    cleaned = "/".join(part.strip() for part in value.lower().split("/"))
    return SEASON_ALIASES.get(cleaned, cleaned)


Season = Annotated[
    Literal[
        "spring",
        "summer",
        "fall",
        "winter",
        "spring/summer",
        "fall/winter",
        "all",
    ],
    BeforeValidator(normalize_season),
]


# ---------- users / auth ----------

class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=12, max_length=128)


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: EmailStr


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


# ---------- items ----------

class ItemCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    category: Normalized = Field(min_length=1, max_length=50)
    color: Normalized | None = Field(default=None, max_length=50)
    brand: str | None = Field(default=None, max_length=80)
    season: Season | None = None


class ItemUpdate(BaseModel):
    name: str = Field(default=None, min_length=1, max_length=120)
    category: Normalized | None = Field(default=None, min_length=1, max_length=50)
    color: Normalized | None = Field(default=None, max_length=50)
    brand: str | None = Field(default=None, max_length=80)
    season: Season | None = None
    
    @field_validator("name", "category")
    @classmethod 
    def no_null(cls, value):
        if value is None:
            raise ValueError("Cannot be Null")
        return value


class ItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    category: str
    color: str | None
    brand: str | None
    season: str | None
    created_at: datetime
    image_path: str | None = Field(default=None, exclude=True)

    @computed_field
    @property
    def has_image(self) -> bool:
        return self.image_path is not None