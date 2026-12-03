from sqlalchemy import (
    Column,
    Integer,
    String,
    DateTime,
    Text,
    func
)

from backend.database import Base


class ScheduledTask(Base):

    __tablename__ = "scheduled_tasks"

    id = Column(Integer, primary_key=True, index=True)

    event_id = Column(
        String(36),
        nullable=False,
        index=True
    )

    contact_id = Column(
        Integer,
        nullable=True
    )

    task_type = Column(
        String(50),
        nullable=False
    )

    status = Column(
        String(20),
        default="PENDING",
        nullable=False
    )

    scheduled_at = Column(
        DateTime(timezone=True),
        nullable=False,
        index=True
    )

    attempts = Column(
        Integer,
        default=0,
        nullable=False
    )

    last_error = Column(Text, nullable=True)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )