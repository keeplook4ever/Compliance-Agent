// ---- Enums ----

export type CheckItemStatus =
  | 'NOT_STARTED'
  | 'IN_PROGRESS'
  | 'IMPLEMENTED'
  | 'VERIFIED'
  | 'NOT_APPLICABLE'

export type Priority = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW'

export type LegalCategory =
  | 'CONTRACT_REVIEW'
  | 'PRIVACY_POLICY'
  | 'DPA'
  | 'RISK_ASSESSMENT'
  | 'REGULATORY_MONITORING'
  | 'AUDIT_RESPONSE'
  | 'LEGAL_SIGNOFF'

export type LegalStatus = 'PENDING' | 'IN_PROGRESS' | 'REVIEW' | 'COMPLETED'

// ---- Framework / Assessment ----

export interface Framework {
  id: number
  name: string
  code: string
  version: string | null
  description: string | null
  is_certified: boolean
  certified_date: string | null
  expiry_date: string | null
  next_audit_date: string | null
  estimated_cert_days: number | null
  estimated_cert_date: string | null
  created_at: string
}

export interface FrameworkStats {
  framework_id: number
  framework_name: string
  total_controls: number
  total_check_items: number
  verified: number
  implemented: number
  in_progress: number
  not_started: number
  not_applicable: number
  completion_rate: number
  estimated_remaining_days: number
}

export interface Domain {
  id: number
  framework_id: number
  code: string
  name: string
  description: string | null
  sort_order: number
}

export interface Control {
  id: number
  domain_id: number
  code: string
  name: string
  description: string | null
  guidance: string | null
  is_mandatory: boolean
}

export interface CheckItem {
  id: number
  control_id: number
  code: string
  description: string | null
  status: CheckItemStatus
  current_state: string | null
  target_state: string | null
  gap_description: string | null
  remediation_plan: string | null
  estimated_days: number | null
  estimated_days_traditional: number | null
  priority: Priority | null
  owner_id: number | null
  stakeholders: string[] | null
  ai_analysis: Record<string, unknown> | null
  ai_analyzed_at: string | null
  created_at: string
  updated_at: string
}

export interface CheckItemUpdate {
  status?: CheckItemStatus
  current_state?: string
  target_state?: string
  gap_description?: string
  remediation_plan?: string
  estimated_days?: number
  priority?: Priority
  stakeholders?: string[]
}

export interface FrameworkControlsResponse {
  domain: Domain
  controls: {
    control: Control
    check_items: CheckItem[]
  }[]
}[]

// ---- Dashboard ----

export interface CertificationCard {
  framework_id: number
  framework_name: string
  framework_code: string
  is_certified: boolean
  completion_rate: number
  total_check_items: number
  verified_items: number
  estimated_cert_date: string | null
  estimated_remaining_days: number
  next_audit_date: string | null
}

export interface DashboardOverview {
  certifications: CertificationCard[]
  overall_completion_rate: number
  total_gaps: number
  critical_gaps: number
  total_estimated_days: number
  legal_tasks_pending: number
}

// ---- Company Profile ----

export interface CompanyProfile {
  industry: string
  employee_count: string
  tech_stack: string[]
  cloud_providers: string[]
  security_tools: string[]
  existing_policies: string[]
  code_management: string[]
  data_management: string[]
  physical_security: string
  third_party_management: string
  additional_context: string
}

// ---- AI ----

export interface GapAnalysisResult {
  gap_description: string
  remediation_plan: string
  estimated_days: number
  estimated_days_traditional: number
  priority: Priority
  stakeholders: string[]
  risks: string[]
  quick_wins: string[]
  evidence_needed: string[]
  parse_error?: boolean
  raw_response?: string
}

export interface PrefillResult {
  current_state: string
  status: 'NOT_STARTED' | 'IN_PROGRESS' | 'IMPLEMENTED'
  confidence: 'HIGH' | 'MEDIUM' | 'LOW'
  gaps: string[]
  evidence_hints: string[]
  stakeholders: string[]
  estimated_days: number
  priority: Priority
  parse_error?: boolean
}

// ---- Legal ----

export interface LegalTask {
  id: number
  framework_id: number | null
  category: LegalCategory
  title: string
  description: string | null
  status: LegalStatus
  assigned_to: string | null
  estimated_days: number | null
  actual_days: number | null
  related_check_items: number[] | null
  deliverable_description: string | null
  due_date: string | null
  priority: string | null
  ai_draft: string | null
  created_at: string
  updated_at: string
}
