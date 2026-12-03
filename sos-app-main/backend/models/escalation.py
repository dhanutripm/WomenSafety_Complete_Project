from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, func
from backend.database import Base

class EscalationHistory(Base):
    __tablename__ = "escalation_history"
    id = Column(Integer, primary_key=True, index=True)
    event_id = Column(String(36), ForeignKey("emergency_events.event_id"), nullable=False)
    contact_id = Column(Integer, ForeignKey("emergency_contacts.id"), nullable=True)
    action = Column(String(50), nullable=False) # CALL_ATTEMPT, SMS_SENT, CONTACT_DECLINED, ESCALATED, RESOLVED
    reason = Column(String(500), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())