import threading, time
from backend.database import SessionLocal
from backend.models.contact import EmergencyContact
from backend.models.emergency import EmergencyEvent
from backend.models.notification import EmergencyNotification
from backend.models.response import EmergencyResponseRecord
from backend.models.escalation import EscalationHistory
from backend.services.notification_service import make_call, send_sms, build_msg

TIMEOUT = 30  # 30 sec per contact as you asked

def _log(db, event_id, cid, action, reason):
    db.add(EscalationHistory(event_id=event_id, contact_id=cid, action=action, reason=reason)); db.commit()

def _notif(db, event, contact, channel, status):
    n = EmergencyNotification(event_id=str(getattr(event,"event_id")), contact_id=int(getattr(contact,"id")), contact_name=str(getattr(contact,"name")), phone=str(getattr(contact,"phone")), channel=channel, delivery_status=status, retry_count=0)
    db.add(n); db.commit(); db.refresh(n); return n

def run_escalation_engine(event_id: str):
    def _run():
        time.sleep(1)
        db = SessionLocal()
        try:
            event = db.query(EmergencyEvent).filter(EmergencyEvent.event_id==event_id).first()
            if event is None: return
            user_id = str(getattr(event,"user_id"))
            contacts = db.query(EmergencyContact).filter(EmergencyContact.user_id==user_id, EmergencyContact.is_active.is_(True)).order_by(EmergencyContact.priority, EmergencyContact.id).all()
            msg = build_msg(event)
            # STEP 1: NOTIFY EVERYONE FIRST
            for c in contacts:
                send_sms(str(getattr(c,"phone")), msg)
                _notif(db, event, c, "SMS", "SENT")
                _log(db, event_id, int(getattr(c,"id")), "SMS_SENT", f"Notification sent to {getattr(c,'name')}")
            # STEP 2: CALL ONE BY ONE FOR 30 SEC
            for idx, contact in enumerate(contacts):
                db.refresh(event)
                if str(getattr(event,"status")) in ["RESPONDING","RESOLVED","CANCELLED"]: return
                setattr(event,"escalation_stage", idx+1); setattr(event,"current_contact_id", int(getattr(contact,"id"))); db.commit()
                _log(db, event_id, int(getattr(contact,"id")), "CALL_ATTEMPT", f"Calling {getattr(contact,'name')} for 30 sec")
                answered = make_call(str(getattr(contact,"phone")), msg)
                if answered:
                    _notif(db, event, contact, "CALL", "CALL_ANSWERED"); return
                _notif(db, event, contact, "CALL", "CALL_FAILED")
                # WAIT 30 SEC
                waited=0
                while waited < TIMEOUT:
                    time.sleep(5); waited+=5
                    db.refresh(event)
                    if str(getattr(event,"status")) in ["RESPONDING","RESOLVED","CANCELLED"]: return
                    resp = db.query(EmergencyResponseRecord).filter(EmergencyResponseRecord.event_id==event_id, EmergencyResponseRecord.contact_id==int(getattr(contact,"id"))).first()
                    if resp is not None and str(getattr(resp,"response_status")) in ["RESPONDING","DECLINED","HELP_CONFIRMED"]: break
                db.refresh(event)
                if str(getattr(event,"status")) in ["RESPONDING","RESOLVED","CANCELLED"]: return
                _log(db, event_id, int(getattr(contact,"id")), "ESCALATED", f"No answer from {getattr(contact,'name')}, calling next")
            db.refresh(event)
            if str(getattr(event,"status"))=="ACTIVE":
                setattr(event,"status","UNRESOLVED"); db.commit()
        finally: db.close()
    threading.Thread(target=_run, daemon=True).start()
def process_escalation(db, event_id: str, user_id: str):
    """Kept for compatibility with emergency_routes.py"""
    from backend.models.response import EmergencyResponseRecord
    from backend.models.contact import EmergencyContact
    event = db.query(EmergencyEvent).filter(EmergencyEvent.event_id==event_id, EmergencyEvent.user_id==user_id).first()
    if event is None:
        return {"status": "error", "message": "Event not found"}
    return {"status": "processed", "event_id": event_id, "message": "Escalation engine is running in background"}