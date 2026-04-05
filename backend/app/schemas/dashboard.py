from pydantic import BaseModel
from datetime import date


class CertificationCard(BaseModel):
    framework_id: int
    framework_name: str
    framework_code: str
    is_certified: bool
    completion_rate: float
    total_check_items: int
    verified_items: int
    estimated_cert_date: date | None = None
    estimated_remaining_days: float
    next_audit_date: date | None = None


class DashboardOverview(BaseModel):
    certifications: list[CertificationCard]
    overall_completion_rate: float
    total_gaps: int
    critical_gaps: int
    total_estimated_days: float
    legal_tasks_pending: int
