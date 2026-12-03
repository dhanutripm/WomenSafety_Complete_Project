from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, UniqueConstraint, func
from backend.database import Base

class EmergencyResponseRecord(Base):
    __tablename__ = "emergency_responses"
    __table_args__ = (UniqueConstraint("event_id", "contact_id", name="uq_event_contact_response"),)
    id = Column(Integer, primary_key=True, index=True)
    event_id = Column(String(36), ForeignKey("emergency_events.event_id"), nullable=False, index=True)
    contact_id = Column(Integer, ForeignKey("emergency_contacts.id"), nullable=False)
    notification_id = Column(Integer, ForeignKey("emergency_notifications.id"), nullable=False)
    response_status = Column(String(30), nullable=False) # RESPONDING, DECLINED, HELP_CONFIRMED
    remarks = Column(String(500), nullable=True)
    response_time = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)