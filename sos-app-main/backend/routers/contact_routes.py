from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.database import get_db
from backend.models.contact import EmergencyContact

router = APIRouter(prefix="/api/contacts", tags=["Contacts"])

@router.post("/")
def add_contact(data: dict, db: Session = Depends(get_db)):
    c = EmergencyContact(user_id=str(data.get("user_id","1")), name=data.get("name"), phone=data.get("phone"), relationship=data.get("relationship","Family"), priority=int(data.get("priority",1)), preferred_channel=data.get("preferred_channel","SMS"), is_active=True)
    db.add(c); db.commit(); db.refresh(c)
    return {"id": c.id, "name": c.name, "phone": c.phone, "priority": c.priority}

@router.get("/")
def list_contacts(user_id: str, db: Session = Depends(get_db)):
    cs = db.query(EmergencyContact).filter(EmergencyContact.user_id==user_id).order_by(EmergencyContact.priority.asc()).all()
    return [{"id": c.id, "name": getattr(c,"name"), "phone": getattr(c,"phone"), "priority": getattr(c,"priority"), "relationship": getattr(c,"relationship")} for c in cs]

@router.delete("/{contact_id}")
def delete_contact(contact_id: int, db: Session = Depends(get_db)):
    c = db.query(EmergencyContact).filter(EmergencyContact.id == contact_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Not found")
    db.delete(c)
    db.commit()
    return {"ok": True, "deleted": contact_id}

@router.put("/{contact_id}")
def update_contact(contact_id: int, data: dict, db: Session = Depends(get_db)):
    c = db.query(EmergencyContact).filter(EmergencyContact.id == contact_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Not found")
    c.name = data.get("name", c.name)
    c.phone = data.get("phone", c.phone)
    c.relationship = data.get("relationship", c.relationship)
    c.priority = data.get("priority", c.priority)
    db.commit()
    db.refresh(c)
    return {"id": c.id, "name": c.name, "phone": c.phone, "priority": c.priority, "relationship": c.relationship}