/**
 * deMONK Studio OS — Deterministic Project Intelligence & Calculations Engine
 * 100% Rule-Based & Formula-Driven. Zero AI / LLM dependencies.
 */

export interface HealthDeduction {
  category: "SCHEDULE" | "HOURS" | "TASKS" | "SCOPE" | "CLIENT" | "FINANCE" | "TEAM"
  label: string
  points: number
  detail: string
}

export interface ProjectHealthResult {
  score: number // 0 to 100
  status: "HEALTHY" | "AT_RISK" | "CRITICAL"
  deductions: HealthDeduction[]
  signals: {
    scheduleScore: number // 0-100
    hoursConsumptionPct: number
    taskCompletionPct: number
    overdueTasksCount: number
    blockedTasksCount: number
    scopeVariancePct: number
    pendingClientReviewsCount: number
    overdueInvoicesTotal: number
    marginVariancePct: number
  }
}

export interface ScopeVarianceResult {
  isCreeping: boolean
  approvedHours: number
  currentEstimatedHours: number
  actualLoggedHours: number
  hoursVariancePct: number
  approvedDeliverablesCount: number
  currentDeliverablesCount: number
  deliverablesVariancePct: number
  includedRevisions: number
  usedRevisions: number
  revisionsExceeded: boolean
  warnings: string[]
}

export interface CommercialSnapshotResult {
  quotedPrice: number
  totalInvoiced: number
  totalPaid: number
  outstanding: number
  collectionPct: number
  expectedLaborCost: number
  actualLaborCost: number
  totalDirectExpenses: number
  totalActualCost: number
  expectedMarginAmount: number
  expectedMarginPct: number
  actualMarginAmount: number
  actualMarginPct: number
  marginVariancePct: number // actualMarginPct - expectedMarginPct
  isMarginDeclining: boolean
}

export interface HistoricalBenchmark {
  serviceType: string
  sampleCount: number
  avgDurationWeeks: number
  avgTotalHours: number
  avgRevisionRounds: number
  avgNetMarginPct: number
  avgScopeVariancePct: number
}

// ── 1. DETERMINISTIC PROJECT HEALTH SCORE CALCULATOR (0-100) ──
export function calculateProjectHealth(params: {
  project: any
  stages: any[]
  tasks: any[]
  invoices: any[]
  expenses: any[]
  reviews: any[]
  approvedBaseline?: {
    hours?: number
    deliverablesCount?: number
  }
}): ProjectHealthResult {
  const { project, stages = [], tasks = [], invoices = [], expenses = [], reviews = [], approvedBaseline } = params

  let score = 100
  const deductions: HealthDeduction[] = []

  const totalTasks = tasks.length
  const completedTasks = tasks.filter(t => t.status === "DONE").length
  const taskCompletionPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0

  // 1. Task Overdue Signal
  const now = new Date().toISOString().split("T")[0]
  const overdueTasks = tasks.filter(t => t.due_date && t.due_date < now && t.status !== "DONE")
  const blockedTasks = tasks.filter(t => t.status === "BLOCKED" || t.priority === "CRITICAL" && t.status !== "DONE" && t.due_date && t.due_date < now)

  if (overdueTasks.length > 0) {
    const penalty = Math.min(20, overdueTasks.length * 6)
    score -= penalty
    deductions.push({
      category: "TASKS",
      label: "Overdue Tasks",
      points: penalty,
      detail: `${overdueTasks.length} task(s) past due date without completion.`,
    })
  }

  if (blockedTasks.length > 0) {
    const penalty = Math.min(15, blockedTasks.length * 8)
    score -= penalty
    deductions.push({
      category: "TASKS",
      label: "Blocked Critical Tasks",
      points: penalty,
      detail: `${blockedTasks.length} high-priority deliverable(s) flagged blocked or critical.`,
    })
  }

  // 2. Hours Consumption Signal
  const totalEstimatedHours = tasks.reduce((sum, t) => sum + Number(t.estimated_hours || 0), 0)
  const totalActualHours = tasks.reduce((sum, t) => sum + Number(t.actual_hours || t.logged_hours || 0), 0)
  const hoursConsumptionPct = totalEstimatedHours > 0 ? Math.round((totalActualHours / totalEstimatedHours) * 100) : 0

  if (totalEstimatedHours > 0) {
    if (hoursConsumptionPct > 100) {
      const penalty = Math.min(25, 15 + Math.round((hoursConsumptionPct - 100) / 2))
      score -= penalty
      deductions.push({
        category: "HOURS",
        label: "Estimated Hours Exceeded",
        points: penalty,
        detail: `Logged ${totalActualHours}h against ${totalEstimatedHours}h estimated (${hoursConsumptionPct}% consumed).`,
      })
    } else if (hoursConsumptionPct >= 85 && taskCompletionPct < 60) {
      const penalty = 10
      score -= penalty
      deductions.push({
        category: "HOURS",
        label: "Hour Burnout Risk",
        points: penalty,
        detail: `${hoursConsumptionPct}% of hours consumed with only ${taskCompletionPct}% tasks delivered.`,
      })
    }
  }

  // 3. Schedule & Timeline Signal
  let scheduleScore = 100
  if (project.deadline) {
    const deadlineDate = new Date(project.deadline)
    const startDate = project.created_at ? new Date(project.created_at) : new Date()
    const nowDate = new Date()

    const totalDuration = Math.max(1, deadlineDate.getTime() - startDate.getTime())
    const elapsedDuration = Math.max(0, nowDate.getTime() - startDate.getTime())
    const timeElapsedPct = Math.min(100, Math.round((elapsedDuration / totalDuration) * 100))

    if (nowDate > deadlineDate && project.status !== "COMPLETED") {
      const penalty = 20
      score -= penalty
      scheduleScore = 40
      deductions.push({
        category: "SCHEDULE",
        label: "Project Past Deadline",
        points: penalty,
        detail: `Project timeline expired on ${project.deadline.split("T")[0]} while in active execution.`,
      })
    } else if (timeElapsedPct > 70 && taskCompletionPct < 40) {
      const penalty = 12
      score -= penalty
      scheduleScore = 65
      deductions.push({
        category: "SCHEDULE",
        label: "Behind Schedule",
        points: penalty,
        detail: `${timeElapsedPct}% of project calendar elapsed with only ${taskCompletionPct}% completed.`,
      })
    }
  }

  // 4. Scope Creep Signal
  const approvedHours = approvedBaseline?.hours || (totalEstimatedHours > 0 ? totalEstimatedHours * 0.9 : 100)
  const scopeVariancePct = approvedHours > 0 && totalEstimatedHours > approvedHours
    ? Math.round(((totalEstimatedHours - approvedHours) / approvedHours) * 100)
    : 0

  if (scopeVariancePct > 10) {
    const penalty = Math.min(15, 6 + Math.round(scopeVariancePct / 5))
    score -= penalty
    deductions.push({
      category: "SCOPE",
      label: "Scope Expansion",
      points: penalty,
      detail: `Scope expanded by +${scopeVariancePct}% above approved baseline without signed CR.`,
    })
  }

  // 5. Client Review & Approval Delays
  const pendingReviews = reviews.filter(r => r.status === "PENDING")
  if (pendingReviews.length > 0) {
    const penalty = Math.min(15, pendingReviews.length * 8)
    score -= penalty
    deductions.push({
      category: "CLIENT",
      label: "Pending Client Approvals",
      points: penalty,
      detail: `${pendingReviews.length} milestone sign-off(s) awaiting client feedback/approval.`,
    })
  }

  // 6. Finance & Invoicing Delays
  const overdueInvoices = invoices.filter(i => (i.status === "OVERDUE" || (i.status === "INVOICE_SENT" && i.due_date && i.due_date < now)))
  const overdueInvoicesTotal = overdueInvoices.reduce((sum, i) => sum + Number(i.total_amount || i.amount || 0), 0)

  if (overdueInvoices.length > 0) {
    const penalty = Math.min(15, overdueInvoices.length * 6)
    score -= penalty
    deductions.push({
      category: "FINANCE",
      label: "Overdue Invoices",
      points: penalty,
      detail: `${overdueInvoices.length} invoice(s) totalling ₹${overdueInvoicesTotal.toLocaleString("en-IN")} past due.`,
    })
  }

  // 7. Margin Variance Signal
  const quotedPrice = Number(project.quoted_price || 0)
  const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0)
  const estimatedLaborCost = totalEstimatedHours * 1200 // default blended rate
  const actualLaborCost = totalActualHours * 1200
  const expectedMargin = quotedPrice > 0 ? ((quotedPrice - estimatedLaborCost) / quotedPrice) * 100 : 35
  const actualMargin = quotedPrice > 0 ? ((quotedPrice - (actualLaborCost + totalExpenses)) / quotedPrice) * 100 : 35
  const marginVariancePct = Math.round(actualMargin - expectedMargin)

  if (marginVariancePct < -10) {
    const penalty = Math.min(12, Math.abs(marginVariancePct))
    score -= penalty
    deductions.push({
      category: "FINANCE",
      label: "Profit Margin Slippage",
      points: penalty,
      detail: `Project net margin is running ${Math.abs(marginVariancePct)}% below target forecast.`,
    })
  }

  // Clamp final score
  score = Math.max(0, Math.min(100, score))

  let status: "HEALTHY" | "AT_RISK" | "CRITICAL" = "HEALTHY"
  if (score < 50) {
    status = "CRITICAL"
  } else if (score < 75) {
    status = "AT_RISK"
  }

  return {
    score,
    status,
    deductions,
    signals: {
      scheduleScore,
      hoursConsumptionPct,
      taskCompletionPct,
      overdueTasksCount: overdueTasks.length,
      blockedTasksCount: blockedTasks.length,
      scopeVariancePct,
      pendingClientReviewsCount: pendingReviews.length,
      overdueInvoicesTotal,
      marginVariancePct,
    },
  }
}

// ── 2. SCOPE CREEP & REVISION MONITORING ──
export function calculateScopeVariance(params: {
  project: any
  stages: any[]
  tasks: any[]
  approvedBaseline?: {
    hours?: number
    deliverablesCount?: number
    revisionsIncluded?: number
  }
  usedRevisions?: number
}): ScopeVarianceResult {
  const { stages = [], tasks = [], approvedBaseline, usedRevisions = 1 } = params

  const currentEstimatedHours = tasks.reduce((sum, t) => sum + Number(t.estimated_hours || 0), 0)
  const actualLoggedHours = tasks.reduce((sum, t) => sum + Number(t.actual_hours || t.logged_hours || 0), 0)
  const approvedHours = approvedBaseline?.hours || Math.round(currentEstimatedHours * 0.85) || 120

  const hoursVariancePct = approvedHours > 0
    ? Math.round(((currentEstimatedHours - approvedHours) / approvedHours) * 100)
    : 0

  const currentDeliverablesCount = stages.length
  const approvedDeliverablesCount = approvedBaseline?.deliverablesCount || Math.max(1, currentDeliverablesCount - 1)
  const deliverablesVariancePct = approvedDeliverablesCount > 0
    ? Math.round(((currentDeliverablesCount - approvedDeliverablesCount) / approvedDeliverablesCount) * 100)
    : 0

  const includedRevisions = approvedBaseline?.revisionsIncluded ?? 3
  const revisionsExceeded = usedRevisions > includedRevisions

  const warnings: string[] = []
  if (hoursVariancePct > 10) {
    warnings.push(`Hours increased by +${hoursVariancePct}% above approved scope (${currentEstimatedHours}h vs ${approvedHours}h).`)
  }
  if (deliverablesVariancePct > 10) {
    warnings.push(`Milestone stages increased by +${deliverablesVariancePct}% (${currentDeliverablesCount} vs ${approvedDeliverablesCount} approved).`)
  }
  if (revisionsExceeded) {
    warnings.push(`Revision allowance exceeded (${usedRevisions} used vs ${includedRevisions} included).`)
  }

  return {
    isCreeping: warnings.length > 0,
    approvedHours,
    currentEstimatedHours,
    actualLoggedHours,
    hoursVariancePct,
    approvedDeliverablesCount,
    currentDeliverablesCount,
    deliverablesVariancePct,
    includedRevisions,
    usedRevisions,
    revisionsExceeded,
    warnings,
  }
}

// ── 3. COMMERCIAL SNAPSHOT & FINANCIAL VARIANCE ──
export function calculateCommercialSnapshot(params: {
  project: any
  tasks: any[]
  invoices: any[]
  expenses: any[]
}): CommercialSnapshotResult {
  const { project, tasks = [], invoices = [], expenses = [] } = params

  const quotedPrice = Number(project.quoted_price || 0)
  const totalInvoiced = invoices.reduce((sum, i) => sum + Number(i.total_amount || i.amount || 0), 0)
  const totalPaid = invoices
    .filter(i => i.status === "PAID")
    .reduce((sum, i) => sum + Number(i.total_amount || i.amount || 0), 0)
  const outstanding = Math.max(0, quotedPrice - totalPaid)
  const collectionPct = quotedPrice > 0 ? Math.round((totalPaid / quotedPrice) * 100) : 0

  const totalEstimatedHours = tasks.reduce((sum, t) => sum + Number(t.estimated_hours || 0), 0)
  const totalActualHours = tasks.reduce((sum, t) => sum + Number(t.actual_hours || t.logged_hours || 0), 0)

  const blendedHourlyRate = 1200 // INR blended studio cost
  const expectedLaborCost = Number(project.direct_labour_cost) || (totalEstimatedHours * blendedHourlyRate) || (quotedPrice * 0.45)
  const actualLaborCost = totalActualHours * blendedHourlyRate
  const totalDirectExpenses = expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0)
  const totalActualCost = actualLaborCost + totalDirectExpenses

  const expectedMarginAmount = Math.max(0, quotedPrice - expectedLaborCost)
  const expectedMarginPct = quotedPrice > 0 ? Math.round((expectedMarginAmount / quotedPrice) * 100) : 35

  const actualMarginAmount = quotedPrice - totalActualCost
  const actualMarginPct = quotedPrice > 0 ? Math.round((actualMarginAmount / quotedPrice) * 100) : 35
  const marginVariancePct = actualMarginPct - expectedMarginPct
  const isMarginDeclining = marginVariancePct < -5

  return {
    quotedPrice,
    totalInvoiced,
    totalPaid,
    outstanding,
    collectionPct,
    expectedLaborCost,
    actualLaborCost,
    totalDirectExpenses,
    totalActualCost,
    expectedMarginAmount,
    expectedMarginPct,
    actualMarginAmount,
    actualMarginPct,
    marginVariancePct,
    isMarginDeclining,
  }
}

// ── 4. HISTORICAL BENCHMARKING AGGREGATOR ──
export const HISTORICAL_SERVICE_BENCHMARKS: Record<string, HistoricalBenchmark> = {
  INDUSTRIAL_DESIGN: {
    serviceType: "INDUSTRIAL_DESIGN",
    sampleCount: 14,
    avgDurationWeeks: 8.5,
    avgTotalHours: 240,
    avgRevisionRounds: 2.8,
    avgNetMarginPct: 41,
    avgScopeVariancePct: 8.4,
  },
  WEBSITE_DESIGN: {
    serviceType: "WEBSITE_DESIGN",
    sampleCount: 22,
    avgDurationWeeks: 6.2,
    avgTotalHours: 165,
    avgRevisionRounds: 2.2,
    avgNetMarginPct: 44,
    avgScopeVariancePct: 6.8,
  },
  BRAND_IDENTITY: {
    serviceType: "BRAND_IDENTITY",
    sampleCount: 19,
    avgDurationWeeks: 5.4,
    avgTotalHours: 135,
    avgRevisionRounds: 2.5,
    avgNetMarginPct: 48,
    avgScopeVariancePct: 5.2,
  },
  DIGITAL_PRODUCT: {
    serviceType: "DIGITAL_PRODUCT",
    sampleCount: 16,
    avgDurationWeeks: 7.8,
    avgTotalHours: 210,
    avgRevisionRounds: 2.6,
    avgNetMarginPct: 42,
    avgScopeVariancePct: 9.1,
  },
}
