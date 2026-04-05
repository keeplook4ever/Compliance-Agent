import enum
from datetime import datetime
from sqlalchemy import String, Text, Enum, DateTime, Boolean, ForeignKey, JSON, func
from sqlalchemy.orm import Mapped, mapped_column
from app.database import Base


class EvidenceType(str, enum.Enum):
    DOCUMENT = "DOCUMENT"
    SCREENSHOT = "SCREENSHOT"
    CONFIG = "CONFIG"
    LOG = "LOG"
    POLICY = "POLICY"
    REPORT = "REPORT"


class Evidence(Base):
    __tablename__ = "evidences"

    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(300))
    description: Mapped[str | None] = mapped_column(Text)
    file_path: Mapped[str | None] = mapped_column(String(500))
    url: Mapped[str | None] = mapped_column(String(500))
    evidence_type: Mapped[EvidenceType] = mapped_column(Enum(EvidenceType))
    check_item_ids: Mapped[dict | None] = mapped_column(JSON)
    uploaded_by: Mapped[int | None] = mapped_column(ForeignKey("users.id"))
    uploaded_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    ai_review_result: Mapped[dict | None] = mapped_column(JSON)
    is_sufficient: Mapped[bool | None] = mapped_column(Boolean)
