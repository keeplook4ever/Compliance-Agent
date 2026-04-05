from pydantic import BaseModel
from datetime import datetime, date
from app.models.legal import LegalCategory, LegalStatus


class LegalTaskCreate(BaseModel):
    framework_id: int | None = None
    category: LegalCategory
    title: str
    description: str | None = None
    assigned_to: str | None = None
    estimated_days: float | None = None
    related_check_items: list[int] | None = None
    deliverable_description: str | None = None
    due_date: date | None = None
    priority: str | None = None


class LegalTaskUpdate(BaseModel):
    status: LegalStatus | None = None
    assigned_to: str | None = None
    actual_days: float | None = None
    ai_draft: str | None = None
    description: str | None = None
    priority: str | None = None
    due_date: date | None = None


class LegalTaskOut(BaseModel):
    id: int
    framework_id: int | None = None
    category: LegalCategory
    title: str
    description: str | None = None
    status: LegalStatus
    assigned_to: str | None = None
    estimated_days: float | None = None
    actual_days: float | None = None
    related_check_items: list | None = None
    deliverable_description: str | None = None
    due_date: date | None = None
    priority: str | None = None
    ai_draft: str | None = None
    created_at: datetime
    updated_at: datetime
    model_config = {"from_attributes": True}


class LegalWorkloadSummary(BaseModel):
    framework_id: int
    framework_name: str
    total_tasks: int
    completed_tasks: int
    total_estimated_days: float
    total_actual_days: float
    by_category: dict[str, int]
