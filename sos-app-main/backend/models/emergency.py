from sqlalchemy import Column, Integer, String, Float, DateTime, func
from backend.database import Base

class EmergencyEvent(Base):
    __tablename__ = "emergency_events"
    id = Column(Integer, primary_key=True, index=True)
    event_id = Column(String(36), unique=True, nullable=False, index=True)
    user_id = Column(String(50), nullable=False, index=True)
    event_type = Column(String(50), default="SOS")
    severity = Column(String(20), default="CRITICAL")
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    status = Column(String(20), default="ACTIVE") # ACTIVE, RESPONDING, RESOLVED, CANCELLED, UNRESOLVED
    current_contact_id = Column(Integer, nullable=True)
    escalation_stage = Column(Integer, default=1)
    created_at = Column(DateTime(timezone=True), server_default=func.now())