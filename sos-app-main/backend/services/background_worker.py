from datetime import datetime, timezone

from sqlalchemy.orm import Session

from backend.database import SessionLocal
from backend.models.scheduled_task import ScheduledTask
from backend.services.escalation_service import process_escalation


def process_due_tasks():

    db: Session = SessionLocal()

    try:

        now = datetime.now(timezone.utc)

        tasks = db.query(ScheduledTask).filter(
            ScheduledTask.status == "PENDING",
            ScheduledTask.scheduled_at <= now
        ).order_by(
            ScheduledTask.scheduled_at
        ).limit(50).with_for_update(
            skip_locked=True
        ).all()

        for task in tasks:

            task.status = "PROCESSING"
            db.commit()

            try:

                if task.task_type == "PROCESS_ESCALATION":

                    event = db.query(
                        __import__(
                            "backend.models.emergency",
                            fromlist=["EmergencyEvent"]
                        ).EmergencyEvent
                    ).filter(
                        __import__(
                            "backend.models.emergency",
                            fromlist=["EmergencyEvent"]
                        ).EmergencyEvent.event_id == task.event_id
                    ).first()

                    if event and event.status == "ACTIVE":

                        process_escalation(
                            db=db,
                            event_id=task.event_id,
                            user_id=event.user_id
                        )

                task.status = "COMPLETED"
                task.last_error = None

            except Exception as error:

                task.attempts += 1
                task.last_error = str(error)

                if task.attempts >= 3:
                    task.status = "FAILED"
                else:
                    task.status = "PENDING"

            db.commit()

    finally:

        db.close()