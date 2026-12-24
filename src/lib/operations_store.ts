/**
 * deMONK Studio OS — Operations Store
 * Reconciled operational data store for Change Requests, Risks, Decisions, Retrospectives, and Client Requests.
 */

export type ChangeRequestStatus = "DRAFT" | "PENDING_CLIENT" | "APPROVED" | "REJECTED" | "IMPLEMENTED" | "CANCELLED"
export type RiskProbability = "LOW" | "MEDIUM" | "HIGH"
export type RiskImpact = "LOW" | "MEDIUM" | "HIGH"
export type RiskSeverity = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL"
export type RiskStatus = "OPEN" | "MITIGATING" | "CLOSED"
export type ClientRequestStatus = "NEW" | "INCLUDED" | "CHANGE_REQUEST" | "REJECTED"

export interface ChangeRequest {
  id: string
  project_id: string
  request_id: string // e.g. "CR-001"
  title: string
  description: string
  reason: string
  requested_by: string
  date: string
  additional_hours: number
  additional_cost: number
  timeline_impact_days: number
  status: ChangeRequestStatus
  approved_by?: string | null
  approved_date?: string | null
  supporting_files?: string[]
  created_at: string
  updated_at: string
}

export interface ProjectRisk {
  id: string
  project_id: string
  title: string
  description: string
  probability: RiskProbability
  impact: RiskImpact
  severity: RiskSeverity
  owner: string
  mitigation: string
  status: RiskStatus
  due_date: string | null
  created_at: string
  updated_at: string
}

export interface ProjectDecision {
  id: string
  project_id: string
  title: string
  description: string
  decision_date: string
  decision_owner: string
  participants: string[]
  impact: string
  related_task_id?: string | null
  attachments?: string[]
  created_at: string
}

export interface ProjectRetrospective {
  id: string
  project_id: string
  planned_hours: number
  actual_hours: number
  planned_weeks: number
  actual_weeks: number
  planned_deliverables: number
  actual_deliverables: number
  included_revisions: number
  used_revisions: number
  expected_margin_pct: number
  actual_margin_pct: number
  what_went_well: string
  what_went_wrong: string
  changes_needed: string
  key_lessons: string
  submitted_by: string
  created_at: string
  updated_at: string
}

export interface ClientRequest {
  id: string
  project_id: string
  title: string
  description: string
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT"
  desired_date: string | null
  reference_files?: string[]
  status: ClientRequestStatus
  converted_task_id?: string | null
  converted_cr_id?: string | null
  resolution_notes?: string | null
  created_at: string
  updated_at: string
}

export interface SavedView {
  id: string
  user_id: string
  context: "WORK" | "PROJECTS" | "INVOICES" | "TEAM"
  name: string
  filters: Record<string, any>
  sort_by?: string
  sort_direction?: "asc" | "desc"
  created_at: string
}

// ── In-Memory Runtime Store (reconciled across HTTP requests) ──

const MEMORY_CHANGE_REQUESTS: ChangeRequest[] = [
  {
    id: "cr-001",
    project_id: "p-01",
    request_id: "CR-001",
    title: "Additional DFM Injection Tooling Feasibility Analysis",
    description: "Client requested detailed mold-flow simulation and undercut slide mechanism optimization for IP67 seal tolerance.",
    reason: "Client engineering team added requirement for ultra-sonic welding ribs.",
    requested_by: "Dr. Siddharth Varma (OmniCore)",
    date: "2026-08-10",
    additional_hours: 24,
    additional_cost: 45000,
    timeline_impact_days: 5,
    status: "APPROVED",
    approved_by: "Pratik Jagtap",
    approved_date: "2026-08-11",
    created_at: "2026-08-10T10:00:00.000Z",
    updated_at: "2026-08-11T14:00:00.000Z",
  }
]

const MEMORY_PROJECT_RISKS: ProjectRisk[] = [
  {
    id: "risk-001",
    project_id: "p-01",
    title: "Vendor Tooling Sample Lead-time Delay",
    description: "CNC prototype shop reported a 4-day queue on 5-axis aluminum milling for drone chassis.",
    probability: "MEDIUM",
    impact: "HIGH",
    severity: "HIGH",
    owner: "Prasad (PM)",
    mitigation: "Fast-track secondary rapid SLA prototype to maintain drop-test validation schedule.",
    status: "OPEN",
    due_date: "2026-08-25",
    created_at: "2026-08-12T11:00:00.000Z",
    updated_at: "2026-08-12T11:00:00.000Z",
  }
]

const MEMORY_PROJECT_DECISIONS: ProjectDecision[] = [
  {
    id: "dec-001",
    project_id: "p-01",
    title: "Selected Matte Anodized Aluminum 6061-T6 for Drone Spine",
    description: "Chose aerospace aluminum alloy over carbon fiber composite to achieve 15% better thermal dissipation and lower tooling costs.",
    decision_date: "2026-08-08",
    decision_owner: "Pratik Jagtap (Director)",
    participants: ["Dr. Siddharth Varma", "Prasad", "Lead Mechanical Engineer"],
    impact: "Enclosure thermal performance + Structural rigidity within weight budget.",
    created_at: "2026-08-08T15:30:00.000Z",
  }
]

const MEMORY_CLIENT_REQUESTS: ClientRequest[] = [
  {
    id: "req-001",
    project_id: "p-01",
    title: "Add quick-release battery latch mechanism",
    description: "We would like to explore a toolless battery swap latch for field operators.",
    priority: "HIGH",
    desired_date: "2026-08-30",
    status: "NEW",
    created_at: "2026-08-15T18:00:00.000Z",
    updated_at: "2026-08-15T18:00:00.000Z",
  }
]

const MEMORY_RETROSPECTIVES: ProjectRetrospective[] = []

const MEMORY_SAVED_VIEWS: SavedView[] = [
  {
    id: "view-01",
    user_id: "user-default",
    context: "WORK",
    name: "My Overdue Tasks",
    filters: { status: "TODO", isOverdue: true },
    created_at: new Date().toISOString(),
  },
  {
    id: "view-02",
    user_id: "user-default",
    context: "PROJECTS",
    name: "Projects At Risk",
    filters: { healthStatus: "AT_RISK" },
    created_at: new Date().toISOString(),
  },
  {
    id: "view-03",
    user_id: "user-default",
    context: "INVOICES",
    name: "Overdue Invoices",
    filters: { status: "OVERDUE" },
    created_at: new Date().toISOString(),
  }
]

// ── CRUD Helpers ──

export function getChangeRequests(projectId?: string): ChangeRequest[] {
  if (!projectId) return MEMORY_CHANGE_REQUESTS
  return MEMORY_CHANGE_REQUESTS.filter(cr => cr.project_id === projectId)
}

export function createChangeRequest(data: Omit<ChangeRequest, "id" | "request_id" | "created_at" | "updated_at">): ChangeRequest {
  const count = MEMORY_CHANGE_REQUESTS.filter(cr => cr.project_id === data.project_id).length + 1
  const newCr: ChangeRequest = {
    ...data,
    id: `cr-${Date.now()}`,
    request_id: `CR-${String(count).padStart(3, "0")}`,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }
  MEMORY_CHANGE_REQUESTS.unshift(newCr)
  return newCr
}

export function updateChangeRequest(id: string, updates: Partial<ChangeRequest>): ChangeRequest | null {
  const idx = MEMORY_CHANGE_REQUESTS.findIndex(cr => cr.id === id)
  if (idx === -1) return null
  MEMORY_CHANGE_REQUESTS[idx] = {
    ...MEMORY_CHANGE_REQUESTS[idx],
    ...updates,
    updated_at: new Date().toISOString(),
  }
  return MEMORY_CHANGE_REQUESTS[idx]
}

export function getProjectRisks(projectId?: string): ProjectRisk[] {
  if (!projectId) return MEMORY_PROJECT_RISKS
  return MEMORY_PROJECT_RISKS.filter(r => r.project_id === projectId)
}

export function createProjectRisk(data: Omit<ProjectRisk, "id" | "created_at" | "updated_at">): ProjectRisk {
  const newRisk: ProjectRisk = {
    ...data,
    id: `risk-${Date.now()}`,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }
  MEMORY_PROJECT_RISKS.unshift(newRisk)
  return newRisk
}

export function updateProjectRisk(id: string, updates: Partial<ProjectRisk>): ProjectRisk | null {
  const idx = MEMORY_PROJECT_RISKS.findIndex(r => r.id === id)
  if (idx === -1) return null
  MEMORY_PROJECT_RISKS[idx] = {
    ...MEMORY_PROJECT_RISKS[idx],
    ...updates,
    updated_at: new Date().toISOString(),
  }
  return MEMORY_PROJECT_RISKS[idx]
}

export function getProjectDecisions(projectId?: string): ProjectDecision[] {
  if (!projectId) return MEMORY_PROJECT_DECISIONS
  return MEMORY_PROJECT_DECISIONS.filter(d => d.project_id === projectId)
}

export function createProjectDecision(data: Omit<ProjectDecision, "id" | "created_at">): ProjectDecision {
  const newDec: ProjectDecision = {
    ...data,
    id: `dec-${Date.now()}`,
    created_at: new Date().toISOString(),
  }
  MEMORY_PROJECT_DECISIONS.unshift(newDec)
  return newDec
}

export function getClientRequests(projectId?: string): ClientRequest[] {
  if (!projectId) return MEMORY_CLIENT_REQUESTS
  return MEMORY_CLIENT_REQUESTS.filter(r => r.project_id === projectId)
}

export function createClientRequest(data: Omit<ClientRequest, "id" | "created_at" | "updated_at">): ClientRequest {
  const newReq: ClientRequest = {
    ...data,
    id: `req-${Date.now()}`,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }
  MEMORY_CLIENT_REQUESTS.unshift(newReq)
  return newReq
}

export function updateClientRequest(id: string, updates: Partial<ClientRequest>): ClientRequest | null {
  const idx = MEMORY_CLIENT_REQUESTS.findIndex(r => r.id === id)
  if (idx === -1) return null
  MEMORY_CLIENT_REQUESTS[idx] = {
    ...MEMORY_CLIENT_REQUESTS[idx],
    ...updates,
    updated_at: new Date().toISOString(),
  }
  return MEMORY_CLIENT_REQUESTS[idx]
}

export function getProjectRetrospective(projectId: string): ProjectRetrospective | null {
  return MEMORY_RETROSPECTIVES.find(r => r.project_id === projectId) || null
}

export function saveProjectRetrospective(data: Omit<ProjectRetrospective, "id" | "created_at" | "updated_at">): ProjectRetrospective {
  const existingIdx = MEMORY_RETROSPECTIVES.findIndex(r => r.project_id === data.project_id)
  const retro: ProjectRetrospective = {
    ...data,
    id: existingIdx >= 0 ? MEMORY_RETROSPECTIVES[existingIdx].id : `retro-${Date.now()}`,
    created_at: existingIdx >= 0 ? MEMORY_RETROSPECTIVES[existingIdx].created_at : new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }
  if (existingIdx >= 0) {
    MEMORY_RETROSPECTIVES[existingIdx] = retro
  } else {
    MEMORY_RETROSPECTIVES.unshift(retro)
  }
  return retro
}

export function getSavedViews(context?: string): SavedView[] {
  if (!context) return MEMORY_SAVED_VIEWS
  return MEMORY_SAVED_VIEWS.filter(v => v.context === context)
}

export function createSavedView(data: Omit<SavedView, "id" | "created_at">): SavedView {
  const newView: SavedView = {
    ...data,
    id: `view-${Date.now()}`,
    created_at: new Date().toISOString(),
  }
  MEMORY_SAVED_VIEWS.unshift(newView)
  return newView
}
