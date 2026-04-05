from pydantic import BaseModel
from datetime import datetime, date
from app.models.framework import CheckItemStatus, Priority


# --- Framework ---
class FrameworkBase(BaseModel):
    name: str
    code: str
    version: str | None = None
    description: str | None = None

class FrameworkCreate(FrameworkBase):
    pass

class FrameworkOut(FrameworkBase):
    id: int
    is_certified: bool
    certified_date: date | None = None
    expiry_date: date | None = None
    next_audit_date: date | None = None
    estimated_cert_days: float | None = None
    estimated_cert_date: date | None = None
    created_at: datetime
    model_config = {"from_attributes": True}

class FrameworkStats(BaseModel):
    framework_id: int
    framework_name: str
    total_controls: int
    total_check_items: int
    verified: int
    implemented: int
    in_progress: int
    not_started: int
    not_applicable: int
    completion_rate: float
    estimated_remaining_days: float


# --- Domain ---
class DomainOut(BaseModel):
    id: int
    framework_id: int
    code: str
    name: str
    description: str | None = None
    sort_order: int
    model_config = {"from_attributes": True}


# --- Control ---
class ControlOut(BaseModel):
    id: int
    domain_id: int
    code: str
    name: str
    description: str | None = None
    guidance: str | None = None
    is_mandatory: bool
    model_config = {"from_attributes": True}


# --- CheckItem ---
class CheckItemBase(BaseModel):
    status: CheckItemStatus | None = None
    current_state: str | None = None
    target_state: str | None = None
    gap_description: str | None = None
    remediation_plan: str | None = None
    estimated_days: float | None = None
    priority: Priority | None = None
    stakeholders: list[str] | None = None

class CheckItemUpdate(CheckItemBase):
    pass

class CheckItemOut(BaseModel):
    id: int
    control_id: int
    code: str
    description: str | None = None
    status: CheckItemStatus
    current_state: str | None = None
    target_state: str | None = None
    gap_description: str | None = None
    remediation_plan: str | None = None
    estimated_days: float | None = None
    estimated_days_traditional: float | None = None
    priority: Priority | None = None
    owner_id: int | None = None
    stakeholders: list | None = None
    ai_analysis: dict | None = None
    ai_analyzed_at: datetime | None = None
    created_at: datetime
    updated_at: datetime
    model_config = {"from_attributes": True}


# --- Company Profile (for AI prefill) ---
class CompanyProfile(BaseModel):
    industry: str
    employee_count: str
    tech_stack: list[str] = []
    cloud_providers: list[str] = []
    security_tools: list[str] = []
    existing_policies: list[str] = []
    code_management: list[str] = []
    data_management: list[str] = []
    physical_security: str = ""
    third_party_management: str = ""
    additional_context: str = ""
