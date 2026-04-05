import axios from 'axios'
import type {
  Framework,
  FrameworkStats,
  Domain,
  CheckItem,
  CheckItemUpdate,
  DashboardOverview,
  CompanyProfile,
  LegalTask,
  FrameworkControlsResponse,
} from '../types'

const http = axios.create({ baseURL: '/api' })

// ---- Frameworks ----

export const getFrameworks = () =>
  http.get<Framework[]>('/frameworks').then(r => r.data)

export const getFramework = (id: number) =>
  http.get<Framework>(`/frameworks/${id}`).then(r => r.data)

export const getFrameworkDomains = (id: number) =>
  http.get<Domain[]>(`/frameworks/${id}/domains`).then(r => r.data)

export const getFrameworkControls = (id: number) =>
  http.get<FrameworkControlsResponse[]>(`/frameworks/${id}/controls`).then(r => r.data)

export const getFrameworkStats = (id: number) =>
  http.get<FrameworkStats>(`/frameworks/${id}/stats`).then(r => r.data)

// ---- Check Items ----

export const getCheckItem = (id: number) =>
  http.get<CheckItem>(`/check-items/${id}`).then(r => r.data)

export const updateCheckItem = (id: number, data: CheckItemUpdate) =>
  http.put<CheckItem>(`/check-items/${id}`, data).then(r => r.data)

export const listCheckItems = (params: {
  framework_id?: number
  status?: string
  priority?: string
}) => http.get<CheckItem[]>('/check-items', { params }).then(r => r.data)

// ---- Dashboard ----

export const getDashboardOverview = () =>
  http.get<DashboardOverview>('/dashboard/overview').then(r => r.data)

// ---- AI ----

export const aiGapAnalysis = (check_item_id: number, current_state?: string) =>
  http.post('/ai/gap-analysis', { check_item_id, current_state }).then(r => r.data)

export const aiEstimate = (check_item_id: number) =>
  http.post('/ai/estimate', { check_item_id }).then(r => r.data)

export const aiPrefill = (framework_id: number, company_profile: CompanyProfile) =>
  http.post('/ai/prefill', { framework_id, company_profile }).then(r => r.data)

// ---- Legal ----

export const getLegalTasks = (params?: { framework_id?: number; status?: string }) =>
  http.get<LegalTask[]>('/legal/tasks', { params }).then(r => r.data)

export const createLegalTask = (data: Partial<LegalTask>) =>
  http.post<LegalTask>('/legal/tasks', data).then(r => r.data)

export const updateLegalTask = (id: number, data: Partial<LegalTask>) =>
  http.put<LegalTask>(`/legal/tasks/${id}`, data).then(r => r.data)

// ---- Seed ----

export const seedAll = () => http.post('/seed').then(r => r.data)

export const seedFramework = (code: string) =>
  http.post(`/seed/${code}`).then(r => r.data)
