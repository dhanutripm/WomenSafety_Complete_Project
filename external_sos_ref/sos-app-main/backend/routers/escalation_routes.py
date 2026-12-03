from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.services.escalation_service import process_escalation


router = APIRouter(
    prefix="/api/emergencies",
    tags=["Emergency Escalation"]
)


@router.post("/{event_id}/process-escalation")
def process_emergency_escalation(
    event_id: str,
    user_id: str,
    db: Session = Depends(get_db)
):

    return process_escalation(
        db=db,
        event_id=event_id,
        user_id=user_id
    )