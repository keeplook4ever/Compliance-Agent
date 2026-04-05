import enum
from datetime import datetime, date
from sqlalchemy import String, Text, Enum, DateTime, Date, Float, Boolean, Integer, ForeignKey, JSON, func
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base


class CheckItemStatus(str, enum.Enum):
    NOT_STARTED = "NOT_STARTED"
    IN_PROGRESS = "IN_PROGRESS"
    IMPLEMENTED = "IMPLEMENTED"
    VERIFIED = "VERIFIED"
    NOT_APPLICABLE = "NOT_APPLICABLE"


class Priority(str, enum.Enum):
    CRITICAL = "CRITICAL"
    HIGH = "HIGH"
    MEDIUM = "MEDIUM"
    LOW = "LOW"


class Framework(Base):
    __tablename__ = "frameworks"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100))
    code: Mapped[str] = mapped_column(String(50), unique=True, index=True)
    version: Mapped[str | None] = mapped_column(String(50))
    description: Mapped[str | None] = mapped_column(Text)

    is_certified: Mapped[bool] = mapped_column(Boolean, default=False)
    certified_date: Mapped[date | None] = mapped_column(Date)
    expiry_date: Mapped[date | None] = mapped_column(Date)
    next_audit_date: Mapped[date | None] = mapped_column(Date)
    estimated_cert_days: Mapped[float | None] = mapped_column(Float)
    estimated_cert_date: Mapped[date | None] = mapped_column(Date)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    domains: Mapped[list["Domain"]] = relationship(back_populates="framework", cascade="all, delete-orphan")


class Domain(Base):
    __tablename__ = "domains"

    id: Mapped[int] = mapped_column(primary_key=True)
    framework_id: Mapped[int] = mapped_column(ForeignKey("frameworks.id"))
    code: Mapped[str] = mapped_column(String(50))
    name: Mapped[str] = mapped_column(String(200))
    description: Mapped[str | None] = mapped_column(Text)
    sort_order: Mapped[int] = mapped_column(Integer, default=0)

    framework: Mapped["Framework"] = relationship(back_populates="domains")
    controls: Mapped[list["Control"]] = relationship(back_populates="domain", cascade="all, delete-orphan")


class Control(Base):
    __tablename__ = "controls"

    id: Mapped[int] = mapped_column(primary_key=True)
    domain_id: Mapped[int] = mapped_column(ForeignKey("domains.id"))
    code: Mapped[str] = mapped_column(String(50))
    name: Mapped[str] = mapped_column(String(300))
    description: Mapped[str | None] = mapped_column(Text)
    guidance: Mapped[str | None] = mapped_column(Text)
    is_mandatory: Mapped[bool] = mapped_column(Boolean, default=True)

    domain: Mapped["Domain"] = relationship(back_populates="controls")
    check_items: Mapped[list["CheckItem"]] = relationship(back_populates="control", cascade="all, delete-orphan")


class CheckItem(Base):
    __tablename__ = "check_items"

    id: Mapped[int] = mapped_column(primary_key=True)
    control_id: Mapped[int] = mapped_column(ForeignKey("controls.id"))
    code: Mapped[str] = mapped_column(String(50))
    description: Mapped[str | None] = mapped_column(Text)

    status: Mapped[CheckItemStatus] = mapped_column(Enum(CheckItemStatus), default=CheckItemStatus.NOT_STARTED)
    current_state: Mapped[str | None] = mapped_column(Text)
    target_state: Mapped[str | None] = mapped_column(Text)
    gap_description: Mapped[str | None] = mapped_column(Text)
    remediation_plan: Mapped[str | None] = mapped_column(Text)

    estimated_days: Mapped[float | None] = mapped_column(Float)
    estimated_days_traditional: Mapped[float | None] = mapped_column(Float)
    priority: Mapped[Priority | None] = mapped_column(Enum(Priority))

    owner_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"))
    stakeholders: Mapped[dict | None] = mapped_column(JSON)
    dependencies: Mapped[dict | None] = mapped_column(JSON)

    ai_analysis: Mapped[dict | None] = mapped_column(JSON)
    ai_analyzed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
    verified_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    verified_by: Mapped[int | None] = mapped_column(ForeignKey("users.id"))

    control: Mapped["Control"] = relationship(back_populates="check_items")
