from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
import uuid
from backend.database import get_db
from backend.models.emergency import EmergencyEvent
from backend.models.notification import EmergencyNotification
from backend.models.response import EmergencyResponseRecord
from backend.models.escalation import EscalationHistory
from backend.services.escalation_service import process_escalation, run_escalation_engine

router = APIRouter(prefix="/api/emergencies", tags=["Emergencies"])

@router.post("/")
def create_emergency(data: dict, db: Session = Depends(get_db)):
    event_id = str(uuid.uuid4())[:8]
    e = EmergencyEvent(event_id=event_id, user_id=str(data.get("user_id","1")), event_type=data.get("event_type","SOS"), severity=data.get("severity","CRITICAL"), latitude=data.get("latitude"), longitude=data.get("longitude"), status="ACTIVE")
    db.add(e); db.commit(); db.refresh(e)
    run_escalation_engine(event_id)
    return {"event_id": event_id, "status": "ACTIVE", "message": "SOS triggered - Calling Priority 1 contact now"}

@router.get("/")
def list_emergencies(user_id: str, db: Session = Depends(get_db)):
    evs = db.query(EmergencyEvent).filter(EmergencyEvent.user_id==user_id).order_by(EmergencyEvent.id.desc()).all()
    return [{"event_id": e.event_id, "event_type": getattr(e,"event_type"), "status": getattr(e,"status"), "escalation_stage": getattr(e,"escalation_stage"), "latitude": getattr(e,"latitude"), "longitude": getattr(e,"longitude"), "created_at": getattr(e,"created_at")} for e in evs]

@router.get("/{event_id}")
def get_one(event_id: str, db: Session = Depends(get_db)):
    e = db.query(EmergencyEvent).filter(EmergencyEvent.event_id==event_id).first()
    if e is None: raise HTTPException(404, "Not found")
    return {"event_id": e.event_id, "user_id": getattr(e,"user_id"), "event_type": getattr(e,"event_type"), "status": getattr(e,"status"), "latitude": getattr(e,"latitude"), "longitude": getattr(e,"longitude"), "escalation_stage": getattr(e,"escalation_stage"), "current_contact_id": getattr(e,"current_contact_id")}

def _get_response_rec(db, event_id, contact_id, status):
    notif = db.query(EmergencyNotification).filter(EmergencyNotification.event_id==event_id, EmergencyNotification.contact_id==contact_id).order_by(EmergencyNotification.id.desc()).first()
    if notif is None: raise HTTPException(404, "No notification yet. Wait for CALL/SMS.")
    rec = db.query(EmergencyResponseRecord).filter(EmergencyResponseRecord.event_id==event_id, EmergencyResponseRecord.contact_id==contact_id).first()
    if rec is None:
        rec = EmergencyResponseRecord(event_id=event_id, contact_id=contact_id, notification_id=int(getattr(notif,"id")), response_status=status)
        db.add(rec)
    else:
        setattr(rec, "response_status", status)
    db.commit()
    return rec

@router.post("/{event_id}/acknowledge")
def acknowledge(event_id: str, contact_id: int, db: Session = Depends(get_db)):
    e = db.query(EmergencyEvent).filter(EmergencyEvent.event_id==event_id).first()
    if e is None: raise HTTPException(404, "Not found")
    _get_response_rec(db, event_id, contact_id, "RESPONDING")
    setattr(e, "status", "RESPONDING"); db.commit()
    return {"message": "You are responding. Escalation stopped."}

@router.post("/{event_id}/decline")
def decline(event_id: str, contact_id: int, db: Session = Depends(get_db)):
    e = db.query(EmergencyEvent).filter(EmergencyEvent.event_id==event_id).first()
    if e is None: raise HTTPException(404, "Not found")
    _get_response_rec(db, event_id, contact_id, "DECLINED")
    setattr(e, "status", "ACTIVE"); db.commit()
    return {"message": "Declined. Will escalate to next contact."}

@router.post("/{event_id}/resolve")
def resolve(event_id: str, db: Session = Depends(get_db)):
    e = db.query(EmergencyEvent).filter(EmergencyEvent.event_id==event_id).first()
    if e is None: raise HTTPException(404, "Not found")
    setattr(e, "status", "RESOLVED"); db.commit()
    return {"message": "Help reached. Resolved."}

@router.post("/{event_id}/cancel")
def cancel(event_id: str, db: Session = Depends(get_db)):
    e = db.query(EmergencyEvent).filter(EmergencyEvent.event_id==event_id).first()
    if e is None: raise HTTPException(404, "Not found")
    setattr(e, "status", "CANCELLED"); db.commit()
    return {"message": "Cancelled."}

@router.get("/{event_id}/notifications")
def notifications(event_id: str, db: Session = Depends(get_db)):
    logs = db.query(EmergencyNotification).filter(EmergencyNotification.event_id==event_id).order_by(EmergencyNotification.id.asc()).all()
    return [{"contact_id": getattr(l,"contact_id"), "contact_name": getattr(l,"contact_name"), "channel": getattr(l,"channel"), "delivery_status": getattr(l,"delivery_status"), "created_at": getattr(l,"created_at")} for l in logs]

@router.get("/{event_id}/history")
def history(event_id: str, db: Session = Depends(get_db)):
    logs = db.query(EscalationHistory).filter(EscalationHistory.event_id==event_id).order_by(EscalationHistory.id.asc()).all()
    return [{"contact_id": getattr(l,"contact_id"), "action": getattr(l,"action"), "reason": getattr(l,"reason"), "created_at": getattr(l,"created_at")} for l in logs]