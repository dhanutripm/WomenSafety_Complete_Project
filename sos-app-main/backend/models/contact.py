from sqlalchemy import Column, Integer, String, Boolean
from backend.database import Base

class EmergencyContact(Base):
    __tablename__ = "emergency_contacts"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(String(50), nullable=False, index=True)
    name = Column(String(100), nullable=False)
    phone = Column(String(16), nullable=False) # +91xxxxxxxxxx
    relationship = Column(String(50), nullable=True)
    priority = Column(Integer, default=1) # 1,2,3
    preferred_channel = Column(String(20), default="SMS") # SMS, CALL
    is_active = Column(Boolean, default=True)