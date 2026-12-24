/**
 * deMONK Studio OS — Operations Intelligence Automated Test Suite
 * Validates deterministic mathematical engines, health scoring, scope variance,
 * commercial snapshot, change request lifecycle, risks, decisions, and automation rules.
 */

import {
  calculateProjectHealth,
  calculateScopeVariance,
  calculateCommercialSnapshot,
  HISTORICAL_SERVICE_BENCHMARKS,
} from "../src/lib/project_intelligence"
import {
  getChangeRequests,
  createChangeRequest,
  updateChangeRequest,
  getProjectRisks,
  createProjectRisk,
  getProjectDecisions,
  createProjectDecision,
  getClientRequests,
  createClientRequest,
  updateClientRequest,
  saveProjectRetrospective,
  getProjectRetrospective,
} from "../src/lib/operations_store"
import { evaluateAutomationRules, SYSTEM_AUTOMATION_RULES } from "../src/lib/automation_engine"

export async function runOperationsIntelligenceTests() {
  console.log("\n=======================================================")
  console.log("  deMONK Studio OS: Operations Intelligence QA Suite  ")
  console.log("=======================================================\n")

  let passed = 0
  let failed = 0

  function assert(condition: boolean, testName: string) {
    if (condition) {
      console.log(`  ✅ PASS: ${testName}`)
      passed++
    } else {
      console.error(`  ❌ FAIL: ${testName}`)
      failed++
    }
  }

  // ── TEST 1: Project Health Score (Healthy Scenario) ──
  console.log("--- 1. Deterministic Health Score Engine ---")
  const healthyProject = { id: "p-01", name: "Alpha", quoted_price: 350000, deadline: "2026-12-31" }
  const healthyTasks = [
    { id: "t-1", estimated_hours: 40, actual_hours: 36, status: "DONE" },
    { id: "t-2", estimated_hours: 20, actual_hours: 15, status: "IN_PROGRESS" },
  ]
  const healthyHealth = calculateProjectHealth({
    project: healthyProject,
    stages: [{ id: "s-1" }],
    tasks: healthyTasks,
    invoices: [{ id: "i-1", status: "PAID", total_amount: 150000 }],
    expenses: [],
    reviews: [{ id: "r-1", status: "APPROVED" }],
  })
  assert(healthyHealth.score >= 80, `Healthy score calculation (Score: ${healthyHealth.score}/100)`)
  assert(healthyHealth.status === "HEALTHY", `Healthy status classification (${healthyHealth.status})`)

  // ── TEST 2: Project Health Score (At Risk Scenario: Overdue Tasks + Hour Burnout) ──
  const atRiskTasks = [
    { id: "t-1", estimated_hours: 20, actual_hours: 45, status: "TODO", due_date: "2026-01-01" },
    { id: "t-2", estimated_hours: 10, actual_hours: 25, status: "BLOCKED", due_date: "2026-01-02", priority: "CRITICAL" },
  ]
  const atRiskInvoices = [
    { id: "i-1", status: "OVERDUE", due_date: "2026-01-01", total_amount: 85000 },
  ]
  const atRiskHealth = calculateProjectHealth({
    project: { id: "p-02", name: "Beta", quoted_price: 150000, deadline: "2026-01-15" },
    stages: [{ id: "s-1" }],
    tasks: atRiskTasks,
    invoices: atRiskInvoices,
    expenses: [],
    reviews: [{ id: "r-1", status: "PENDING" }],
  })
  assert(atRiskHealth.score < 50, `At-Risk/Critical score deduction (Score: ${atRiskHealth.score}/100)`)
  assert(atRiskHealth.deductions.length >= 3, `Identified multiple risk deductions (${atRiskHealth.deductions.length} deductions)`)

  // ── TEST 3: Scope Creep & Revision Threshold Engine ──
  console.log("\n--- 2. Scope Creep & Revision Detection ---")
  const scopeCreepResult = calculateScopeVariance({
    project: healthyProject,
    stages: [{ id: "s-1" }, { id: "s-2" }, { id: "s-3" }],
    tasks: [
      { id: "t-1", estimated_hours: 180, actual_hours: 90 },
    ],
    approvedBaseline: { hours: 100, deliverablesCount: 2, revisionsIncluded: 3 },
    usedRevisions: 4,
  })
  assert(scopeCreepResult.isCreeping === true, "Detected scope expansion exceeding threshold")
  assert(scopeCreepResult.hoursVariancePct === 80, `Correct scope hours variance percentage (+${scopeCreepResult.hoursVariancePct}%)`)
  assert(scopeCreepResult.revisionsExceeded === true, "Detected revision allowance breach (4 used vs 3 included)")

  // ── TEST 4: Commercial Snapshot & Margin Engine ──
  console.log("\n--- 3. Commercial Snapshot & Financial Variance ---")
  const snapshot = calculateCommercialSnapshot({
    project: { quoted_price: 500000, direct_labour_cost: 200000 },
    tasks: [{ estimated_hours: 150, actual_hours: 120 }],
    invoices: [
      { status: "PAID", total_amount: 300000 },
      { status: "SENT", total_amount: 200000 },
    ],
    expenses: [{ amount: 25000 }],
  })
  assert(snapshot.quotedPrice === 500000, "Quoted price parsed accurately")
  assert(snapshot.totalPaid === 300000, "Collected payments calculated accurately")
  assert(snapshot.outstanding === 200000, "Outstanding collections calculated accurately")
  assert(snapshot.actualMarginAmount === 500000 - (120 * 1200 + 25000), `Accurate actual margin amount (₹${snapshot.actualMarginAmount})`)

  // ── TEST 5: Change Request Lifecycle ──
  console.log("\n--- 4. Change Request Operations ---")
  const cr = createChangeRequest({
    project_id: "p-test-01",
    title: "IP68 Seal Feasibility Analysis",
    description: "Extra tooling undercut design",
    reason: "Client added waterproof requirement",
    requested_by: "Client CTO",
    date: "2026-08-16",
    additional_hours: 20,
    additional_cost: 40000,
    timeline_impact_days: 4,
    status: "DRAFT",
  })
  assert(cr.request_id.startsWith("CR-"), `Auto-generated CR identifier (${cr.request_id})`)
  const updatedCr = updateChangeRequest(cr.id, { status: "APPROVED", approved_by: "Pratik Jagtap" })
  assert(updatedCr?.status === "APPROVED", "Successfully transitioned CR to APPROVED status")

  // ── TEST 6: Project Risk Register ──
  console.log("\n--- 5. Project Risk Register ---")
  const risk = createProjectRisk({
    project_id: "p-test-01",
    title: "5-Axis CNC Lead-time Delay",
    description: "Machine shop queue",
    probability: "HIGH",
    impact: "HIGH",
    severity: "HIGH",
    owner: "Prasad",
    mitigation: "Parallel 3D printing SLA validation",
    status: "OPEN",
    due_date: "2026-08-30",
  })
  assert(risk.severity === "HIGH", "Saved and categorized project risk")

  // ── TEST 7: Project Decision Log ──
  console.log("\n--- 6. Project Decision Log ---")
  const dec = createProjectDecision({
    project_id: "p-test-01",
    title: "Adopt Polycarbonate-ABS Blend for Drone Shell",
    description: "Superior impact resistance",
    decision_date: "2026-08-16",
    decision_owner: "Director",
    participants: ["Director", "PM", "Mechanical Lead"],
    impact: "Weight budget and drop-test tolerance met",
  })
  assert(dec.title.includes("Polycarbonate"), "Recorded architectural decision")

  // ── TEST 8: Client Request Intake ──
  console.log("\n--- 7. Client Request Intake & Conversion ---")
  const clientReq = createClientRequest({
    project_id: "p-test-01",
    title: "Add quick-release battery lock",
    description: "Field operator swap mechanism",
    priority: "HIGH",
    desired_date: "2026-09-01",
    status: "NEW",
  })
  assert(clientReq.status === "NEW", "Submitted client portal request")
  const converted = updateClientRequest(clientReq.id, {
    status: "CHANGE_REQUEST",
    converted_cr_id: cr.id,
  })
  assert(converted?.status === "CHANGE_REQUEST", "Converted client request to Change Request")

  // ── TEST 9: Project Retrospective ──
  console.log("\n--- 8. Project Retrospective & Lessons Capture ---")
  const retro = saveProjectRetrospective({
    project_id: "p-test-01",
    planned_hours: 160,
    actual_hours: 175,
    planned_weeks: 6,
    actual_weeks: 7,
    planned_deliverables: 8,
    actual_deliverables: 9,
    included_revisions: 3,
    used_revisions: 3,
    expected_margin_pct: 45,
    actual_margin_pct: 39,
    what_went_well: "Rapid prototyping validated concept in week 2",
    what_went_wrong: "Tooling vendor slide delay",
    changes_needed: "Mandate DFM review earlier",
    key_lessons: "Clear CR tracking preserved margins",
    submitted_by: "Director",
  })
  assert(retro.actual_margin_pct === 39, "Saved post-completion retrospective metrics")
  const fetchedRetro = getProjectRetrospective("p-test-01")
  assert(fetchedRetro?.key_lessons.length! > 0, "Retrieved retrospective institutional memory")

  // ── TEST 10: Deterministic Automation Rules Engine ──
  console.log("\n--- 9. Deterministic Automation Rules Engine ---")
  assert(SYSTEM_AUTOMATION_RULES.length >= 7, `Initialized ${SYSTEM_AUTOMATION_RULES.length} deterministic system rules`)
  const triggeredRules = evaluateAutomationRules({
    projectId: "p-01",
    taskId: "t-01",
    dueDate: "2026-01-01", // overdue
    estimatedHours: 40,
    actualHours: 48, // > 100%
    scopeVariancePct: 15, // > 10%
  })
  assert(triggeredRules.length >= 3, `Evaluated event and triggered ${triggeredRules.length} deterministic governance rules`)

  console.log("\n=======================================================")
  console.log(`  QA SUMMARY: ${passed} PASSED | ${failed} FAILED`)
  console.log("=======================================================\n")

  if (failed > 0) {
    process.exit(1)
  }
}

runOperationsIntelligenceTests()
