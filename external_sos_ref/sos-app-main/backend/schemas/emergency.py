
from typing import Literal, Optional
from datetime import datetime

from pydantic import BaseModel, Field, ConfigDict


class EmergencyCreate(BaseModel):

    user_id: str = Field(
        min_length=1,
        max_length=100
    )

    event_type: Literal[
        "SOS",
        "MEDICAL",
        "ACCIDENT",
        "HARASSMENT",
        "OTHER"
    ] = "SOS"

    severity: Literal[
        "LOW",
        "MEDIUM",
        "HIGH",
        "CRITICAL"
    ] = "CRITICAL"

    latitude: Optional[float] = Field(
        default=None,
        ge=-90,
        le=90
    )

    longitude: Optional[float] = Field(
        default=None,
        ge=-180,
        le=180
    )

    location_accuracy: Optional[float] = Field(
        default=None,
        gt=0
    )


class NotificationResponse(BaseModel):

    id: int
    event_id: str
    contact_id: int
    contact_name: str
    phone: str
    channel: str
    delivery_status: str
    retry_count: int

    model_config = ConfigDict(from_attributes=True)


class EmergencyResponse(BaseModel):

    event_id: str
    user_id: str
    event_type: str
    severity: str
    status: str

    latitude: Optional[float]
    longitude: Optional[float]
    location_accuracy: Optional[float]
    location_timestamp: Optional[datetime]

    created_at: datetime

    notifications: list[NotificationResponse] = []

    model_config = ConfigDict(from_attributes=True)
