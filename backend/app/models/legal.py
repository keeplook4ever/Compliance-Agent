import enum
from datetime import datetime, date
from sqlalchemy import String, Text, Enum, DateTime, Date, Float, ForeignKey, JSON, func
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base


class LegalCategory(str, enum.Enum):
    CONTRACT_REVIEW = "CONTRACT_REVIEW"
    PRIVACY_POLICY = "PRIVACY_POLICY"
    DPA = "DPA"
    RISK_ASSESSMENT = "RISK_ASSESSMENT"
    REGULATORY_MONITORING = "REGULATORY_MONITORING"
    AUDIT_RESPONSE = "AUDIT_RESPONSE"
    LEGAL_SIGNOFF = "LEGAL_SIGNOFF"


class LegalStatus(str, enum.Enum):
    PENDING = "PENDING"
    IN_PROGRESS = "IN_PROGRESS"
    REVIEW = "REVIEW"
    COMPLETED = "COMPLETED"


class LegalTask(Base):
    __tablename__ = "legal_tasks"

    id: Mapped[int] = mapped_column(primary_key=True)
    framework_id: Mapped[int | None] = mapped_column(ForeignKey("frameworks.id"))
    category: Mapped[LegalCategory] = mapped_column(Enum(LegalCategory))
    title: Mapped[str] = mapped_column(String(300))
    description: Mapped[str | None] = mapped_column(Text)
    status: Mapped[LegalStatus] = mapped_column(Enum(LegalStatus), default=LegalStatus.PENDING)
    assigned_to: Mapped[str | None] = mapped_column(String(100))
    estimated_days: Mapped[float | None] = mapped_column(Float)
    actual_days: Mapped[float | None] = mapped_column(Float)
    related_check_items: Mapped[dict | None] = mapped_column(JSON)
    deliverable_description: Mapped[str | None] = mapped_column(Text)
    due_date: Mapped[date | None] = mapped_column(Date)
    priority: Mapped[str | None] = mapped_column(String(20))
    ai_draft: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    deliverables: Mapped[list["LegalDeliverable"]] = relationship(back_populates="task", cascade="all, delete-orphan")


class LegalDeliverable(Base):
    __tablename__ = "legal_deliverables"

    id: Mapped[int] = mapped_column(primary_key=True)
    legal_task_id: Mapped[int] = mapped_column(ForeignKey("legal_tasks.id"))
    title: Mapped[str] = mapped_column(String(300))
    file_path: Mapped[str | None] = mapped_column(String(500))
    version: Mapped[str | None] = mapped_column(String(50))
    status: Mapped[str | None] = mapped_column(String(50))
    reviewed_by: Mapped[str | None] = mapped_column(String(100))
    reviewed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    task: Mapped["LegalTask"] = relationship(back_populates="deliverables")
