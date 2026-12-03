
from typing import Literal, Optional
from datetime import datetime

from pydantic import BaseModel, Field, ConfigDict


class EmergencyResponseCreate(BaseModel):

    user_id: str = Field(
        min_length=1,
        max_length=100
    )

    contact_id: int = Field(gt=0)

    notification_id: int = Field(gt=0)

    action: Literal[
        "RESPONDING",
        "DECLINED",
        "HELP_CONFIRMED"
    ]

    remarks: Optional[str] = Field(
        default=None,
        max_length=500
    )


class EmergencyResponseOutput(BaseModel):

    id: int
    event_id: str
    contact_id: int
    notification_id: int
    response_status: str
    remarks: Optional[str]
    response_time: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
