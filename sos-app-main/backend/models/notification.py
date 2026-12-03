from sqlalchemy import Column, Integer, String, ForeignKey, DateTime, func
from backend.database import Base

class EmergencyNotification(Base):
    __tablename__ = "emergency_notifications"
    id = Column(Integer, primary_key=True, index=True)
    event_id = Column(String(36), ForeignKey("emergency_events.event_id"), nullable=False, index=True)
    contact_id = Column(Integer, ForeignKey("emergency_contacts.id"), nullable=False)
    contact_name = Column(String(100), nullable=False)
    phone = Column(String(16), nullable=False)
    channel = Column(String(20), nullable=False) # CALL, SMS
    delivery_status = Column(String(20), default="SIMULATED") # CALL_ATTEMPTED, CALL_FAILED, SENT, DELIVERED, FAILED
    retry_count = Column(Integer, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)