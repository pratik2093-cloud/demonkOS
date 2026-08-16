/**
 * deMONK Studio OS — Deterministic Automation Rules Engine
 * 100% Rule-Based & Event-Driven. Zero AI.
 */

export interface AutomationRule {
  id: string
  name: string
  trigger: "TASK_OVERDUE" | "HOURS_WARNING" | "HOURS_EXCEEDED" | "SCOPE_VARIANCE" | "INVOICE_OVERDUE" | "STAGE_COMPLETE" | "CLIENT_APPROVED"
  condition: string
  action: string
  is_active: boolean
}

export interface AutomationEventPayload {
  projectId?: string
  taskId?: string
  stageId?: string
  invoiceId?: string
  userId?: string
  actualHours?: number
  estimatedHours?: number
  dueDate?: string
  scopeVariancePct?: number
  metadata?: Record<string, any>
}

export interface RuleEvaluationResult {
  ruleId: string
  triggered: boolean
  actionTaken: string
  alertGenerated?: {
    type: string
    severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL"
    message: string
    actionUrl: string
  }
}

export const SYSTEM_AUTOMATION_RULES: AutomationRule[] = [
  {
    id: "rule-01",
    name: "Task Overdue Assignee Alert",
    trigger: "TASK_OVERDUE",
    condition: "Task due date is in the past and status is not DONE",
    action: "Send notification to assignee and flag task overdue",
    is_active: true,
  },
  {
    id: "rule-02",
    name: "Hour Threshold (80%) Burnout Alert",
    trigger: "HOURS_WARNING",
    condition: "Logged hours reach or exceed 80% of estimated hours",
    action: "Alert Project Manager to review deliverable scope",
    is_active: true,
  },
  {
    id: "rule-03",
    name: "Budget / Estimated Hour Exceeded Flag",
    trigger: "HOURS_EXCEEDED",
    condition: "Logged hours exceed 100% of estimated hours",
    action: "Deduct Project Health points and flag for Change Request",
    is_active: true,
  },
  {
    id: "rule-04",
    name: "Scope Creep Detection (>10%)",
    trigger: "SCOPE_VARIANCE",
    condition: "Current scope exceeds approved baseline by more than 10%",
    action: "Generate Studio Attention alert and prompt for Change Request",
    is_active: true,
  },
  {
    id: "rule-05",
    name: "Invoice Overdue Collections Trigger",
    trigger: "INVOICE_OVERDUE",
    condition: "Invoice is SENT and due date is 7+ days in the past",
    action: "Flag invoice as OVERDUE and surface in Finance Attention",
    is_active: true,
  },
  {
    id: "rule-06",
    name: "Stage Milestone Completion Ready",
    trigger: "STAGE_COMPLETE",
    condition: "All tasks and subtasks in milestone stage are DONE",
    action: "Flag milestone stage ready for client sign-off review",
    is_active: true,
  },
  {
    id: "rule-07",
    name: "Client Approval Workflow Progression",
    trigger: "CLIENT_APPROVED",
    condition: "Client approves milestone on Client Portal",
    action: "Advance milestone stage and generate next stage tasks",
    is_active: true,
  },
]

export function evaluateAutomationRules(payload: AutomationEventPayload): RuleEvaluationResult[] {
  const results: RuleEvaluationResult[] = []

  const now = new Date().toISOString().split("T")[0]

  // Rule 1: Task Overdue
  if (payload.dueDate && payload.dueDate < now) {
    results.push({
      ruleId: "rule-01",
      triggered: true,
      actionTaken: "Task flagged overdue and alert generated for assignee",
      alertGenerated: {
        type: "TASK_OVERDUE",
        severity: "HIGH",
        message: `Task is past due date (${payload.dueDate}).`,
        actionUrl: `/dashboard/work`,
      },
    })
  }

  // Rule 2 & 3: Hours Warning & Exceeded
  if (payload.estimatedHours && payload.estimatedHours > 0 && payload.actualHours !== undefined) {
    const ratio = payload.actualHours / payload.estimatedHours
    if (ratio > 1.0) {
      results.push({
        ruleId: "rule-03",
        triggered: true,
        actionTaken: "Estimated hours exceeded. Project health adjusted.",
        alertGenerated: {
          type: "HOURS_EXCEEDED",
          severity: "CRITICAL",
          message: `Deliverable has exceeded estimated hours (${payload.actualHours}h / ${payload.estimatedHours}h).`,
          actionUrl: `/dashboard/projects/${payload.projectId || ""}`,
        },
      })
    } else if (ratio >= 0.8) {
      results.push({
        ruleId: "rule-02",
        triggered: true,
        actionTaken: "80% hour threshold reached. PM notified.",
        alertGenerated: {
          type: "HOURS_WARNING",
          severity: "MEDIUM",
          message: `Deliverable reached ${Math.round(ratio * 100)}% of estimated budget.`,
          actionUrl: `/dashboard/projects/${payload.projectId || ""}`,
        },
      })
    }
  }

  // Rule 4: Scope Variance
  if (payload.scopeVariancePct && payload.scopeVariancePct > 10) {
    results.push({
      ruleId: "rule-04",
      triggered: true,
      actionTaken: "Scope expansion detected. Change request workflow prompted.",
      alertGenerated: {
        type: "SCOPE_VARIANCE",
        severity: "HIGH",
        message: `Scope expanded by +${payload.scopeVariancePct}% above approved baseline.`,
        actionUrl: `/dashboard/projects/${payload.projectId || ""}`,
      },
    })
  }

  return results
}
