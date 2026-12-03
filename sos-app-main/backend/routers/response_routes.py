
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from backend.database import get_db

from backend.models.contact import EmergencyContact
from backend.models.emergency import EmergencyEvent
from backend.models.notification import EmergencyNotification
from backend.models.response import EmergencyResponseRecord

from backend.schemas.response import (
    EmergencyResponseCreate,
    EmergencyResponseOutput
)


router = APIRouter(
    prefix="/api/emergencies",
    tags=["Emergency Responses"]
)


@router.post(
    "/{event_id}/responses",
    response_model=EmergencyResponseOutput
)
def submit_emergency_response(
    event_id: str,
    response_data: EmergencyResponseCreate,
    db: Session = Depends(get_db)
):

    # 1. Check whether the emergency exists
    event = (
        db.query(EmergencyEvent)
        .filter(
            EmergencyEvent.event_id == event_id,
            EmergencyEvent.user_id == response_data.user_id
        )
        .first()
    )

    if not event:
        raise HTTPException(
            status_code=404,
            detail="Emergency event not found"
        )

    if event.status != "ACTIVE":
        raise HTTPException(
            status_code=409,
            detail="This emergency is no longer active"
        )

    # 2. Check whether the contact belongs to this user
    contact = (
        db.query(EmergencyContact)
        .filter(
            EmergencyContact.id == response_data.contact_id,
            EmergencyContact.user_id == response_data.user_id
        )
        .first()
    )

    if not contact:
        raise HTTPException(
            status_code=404,
            detail="Emergency contact not found"
        )

    # 3. Verify that this notification belongs to
    # this event and this contact
    notification = (
        db.query(EmergencyNotification)
        .filter(
            EmergencyNotification.id == response_data.notification_id,
            EmergencyNotification.event_id == event_id,
            EmergencyNotification.contact_id == contact.id
        )
        .first()
    )

    if not notification:
        raise HTTPException(
            status_code=404,
            detail="Notification not found for this contact and event"
        )

    # 4. Find the contact's existing response
    existing_response = (
        db.query(EmergencyResponseRecord)
        .filter(
            EmergencyResponseRecord.event_id == event_id,
            EmergencyResponseRecord.contact_id == contact.id
        )
        .with_for_update()
        .first()
    )
    if (
        existing_response is None
        and response_data.action == "HELP_CONFIRMED"
    ):
        raise HTTPException(
            status_code=409,
            detail="Contact must acknowledge the emergency before confirming help."
        )

    new_status = response_data.action

    # 5. Define permitted response transitions
    if existing_response:

        current_status = existing_response.response_status

        allowed_transitions = {
            "RESPONDING": {
                "RESPONDING",
                "HELP_CONFIRMED"
            },
            "DECLINED": {
                "DECLINED"
            },
            "HELP_CONFIRMED": {
                "HELP_CONFIRMED"
            }
        }

        if new_status not in allowed_transitions.get(
            current_status, set()
        ):
            raise HTTPException(
                status_code=409,
                detail=(
                    f"Cannot change response from "
                    f"{current_status} to {new_status}"
                )
            )

        existing_response.response_status = new_status
        existing_response.remarks = response_data.remarks

        db.commit()
        db.refresh(existing_response)

        return existing_response

    # 6. Create a new response
    new_response = EmergencyResponseRecord(
        event_id=event_id,
        contact_id=contact.id,
        notification_id=notification.id,
        response_status=new_status,
        remarks=response_data.remarks
    )

    db.add(new_response)

    try:
        db.commit()
        db.refresh(new_response)

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="A response already exists for this contact"
        )

    return new_response


# Retrieve all responses for an emergency
@router.get(
    "/{event_id}/responses",
    response_model=list[EmergencyResponseOutput]
)
def get_emergency_responses(
    event_id: str,
    user_id: str,
    db: Session = Depends(get_db)
):

    event = (
        db.query(EmergencyEvent)
        .filter(
            EmergencyEvent.event_id == event_id,
            EmergencyEvent.user_id == user_id
        )
        .first()
    )

    if not event:
        raise HTTPException(
            status_code=404,
            detail="Emergency event not found"
        )

    responses = (
        db.query(EmergencyResponseRecord)
        .filter(
            EmergencyResponseRecord.event_id == event_id
        )
        .order_by(
            EmergencyResponseRecord.response_time.asc()
        )
        .all()
    )

    return responses
