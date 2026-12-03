
from typing import Literal, Optional

from pydantic import BaseModel, Field, ConfigDict


class ContactCreate(BaseModel):

    user_id: str = Field(min_length=1, max_length=100)

    name: str = Field(min_length=2, max_length=100)

    phone: str = Field(
        pattern=r"^\+?[1-9]\d{7,14}$",
        description="International phone format, e.g. +919876543210"
    )

    relationship: Optional[str] = Field(
        default=None,
        max_length=50
    )

    priority: int = Field(default=1, ge=1, le=20)

    preferred_channel: Literal["sms", "push", "call"] = "sms"


class ContactUpdate(BaseModel):

    name: str = Field(min_length=2, max_length=100)

    phone: str = Field(
        pattern=r"^\+?[1-9]\d{7,14}$"
    )

    relationship: Optional[str] = Field(
        default=None,
        max_length=50
    )

    priority: int = Field(ge=1, le=20)

    preferred_channel: Literal["sms", "push", "call"]


class ContactStatusUpdate(BaseModel):

    is_active: bool


class ContactResponse(BaseModel):

    id: int
    user_id: str
    name: str
    phone: str
    relationship: Optional[str]
    priority: int
    preferred_channel: str
    is_active: bool

    model_config = ConfigDict(from_attributes=True)
