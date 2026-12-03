from datetime import datetime, timezone, timedelta

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.models.emergency import EmergencyEvent
from backend.models.scheduled_task import ScheduledTask


router = APIRouter(
    prefix="/api/emergencies",
    tags=["Background Scheduling"]
)


@router.post("/{event_id}/schedule-escalation")
def schedule_escalation(
    event_id: str,
    user_id: str,
    delay_seconds: int = 60,
    db: Session = Depends(get_db)
):

    if delay_seconds < 10 or delay_seconds > 3600:
        raise HTTPException(
            status_code=400,
            detail="Delay must be between 10 and 3600 seconds"
        )

    event = db.query(EmergencyEvent).filter(
        EmergencyEvent.event_id == event_id,
        EmergencyEvent.user_id == user_id
    ).first()

    if not event:
        raise HTTPException(
            status_code=404,
            detail="Emergency event not found"
        )

    if event.status != "ACTIVE":
        raise HTTPException(
            status_code=409,
            detail="Emergency is not active"
        )

    task = ScheduledTask(
        event_id=event_id,
        task_type="PROCESS_ESCALATION",
        status="PENDING",
        scheduled_at=datetime.now(timezone.utc)
        + timedelta(seconds=delay_seconds)
    )

    db.add(task)
    db.commit()
    db.refresh(task)

    return {
        "message": "Escalation task scheduled",
        "task_id": task.id,
        "scheduled_at": task.scheduled_at
    }