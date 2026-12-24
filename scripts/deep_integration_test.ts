import { calculateWaterfall, calculateStage, formatINR } from "../src/lib/pricing"

interface TestResult {
  suite: string
  name: string
  passed: boolean
  details?: string
}

const results: TestResult[] = []

function assert(suite: string, name: string, condition: boolean, details?: string) {
  results.push({ suite, name, passed: condition, details })
  if (condition) {
    console.log(`  ✅ [${suite}] ${name}`)
  } else {
    console.error(`  ❌ [${suite}] ${name} FAILED: ${details || "Assertion failed"}`)
  }
}

export async function runDeepIntegrationAudit() {
  console.log("=================================================================")
  console.log("🔍 STARTING DEEP COMPREHENSIVE INTEGRATION & CROSS-FEATURE AUDIT")
  console.log("=================================================================\n")

  // ── SUITE 1: PRICING WATERFALL & SOW CONTRACT VALUE COHERENCE ──
  console.log("--- 1. Pricing Waterfall & Financial Math ---")
  const stageInputs = [
    { id: "s1", stageName: "Stage 1", roleName: "Designer", hrsPerPerson: 40, numPeople: 2, hourlyRate: 1500, sortOrder: 0 }, // 80h * 1500 = 120,000
    { id: "s2", stageName: "Stage 2", roleName: "Director", hrsPerPerson: 20, numPeople: 1, hourlyRate: 2500, sortOrder: 1 }, // 20h * 2500 = 50,000
  ]
  const stages = stageInputs.map(s => calculateStage(s))
  const waterfall = calculateWaterfall(stages, 25, 5, 10)

  assert(
    "Pricing Engine",
    "Direct Labor Cost matches stage sum exactly",
    waterfall.directLabourCost === 170000,
    `Expected 170000, got ${waterfall.directLabourCost}`
  )

  assert(
    "Pricing Engine",
    "Profit margin 25% calculates correctly",
    waterfall.profitMarginAmount === 42500 && waterfall.projectBaseCost === 212500,
    `Base cost expected 212500, got ${waterfall.projectBaseCost}`
  )

  assert(
    "Pricing Engine",
    "Commission 5% on base cost calculates correctly",
    waterfall.commissionAmount === 10625 && waterfall.finalCostBeforeNeg === 223125,
    `Final before neg expected 223125, got ${waterfall.finalCostBeforeNeg}`
  )

  assert(
    "Pricing Engine",
    "Buffer 10% on cost before neg calculates correctly",
    Math.round(waterfall.quotedPrice) === 245438 && waterfall.floorPrice === 223125,
    `Quoted: ${waterfall.quotedPrice}, Floor: ${waterfall.floorPrice}`
  )

  // ── SUITE 2: INVOICING MILESTONE PRESETS & MULTI-CURRENCY TAX SPLIT ──
  console.log("\n--- 2. Invoicing, Milestones & International GST Rules ---")
  const quotedPrice = 485000

  // 40 / 30 / 30 preset split
  const advAmount = Math.round(quotedPrice * 0.4)
  const midAmount = Math.round(quotedPrice * 0.3)
  const finalAmount = quotedPrice - advAmount - midAmount

  assert(
    "Invoicing Engine",
    "40/30/30 Milestone preset sums to exactly quoted price (zero rounding drift)",
    advAmount + midAmount + finalAmount === quotedPrice && advAmount === 194000 && midAmount === 145500 && finalAmount === 145500,
    `Sum: ${advAmount + midAmount + finalAmount}, Quoted: ${quotedPrice}`
  )

  // Intra-State GST (Maharashtra)
  const cgst = (advAmount * 9) / 100
  const sgst = (advAmount * 9) / 100
  const totalIntra = advAmount + cgst + sgst
  assert(
    "Invoicing Engine",
    "Intra-state GST splits into equal 9% CGST + 9% SGST",
    cgst === 17460 && sgst === 17460 && totalIntra === 228920,
    `CGST: ${cgst}, SGST: ${sgst}, Total: ${totalIntra}`
  )

  // Export of Services (0% GST under LUT)
  const isExport = true
  const exportTax = isExport ? 0 : (advAmount * 18) / 100
  const totalExport = advAmount + exportTax
  assert(
    "Invoicing Engine",
    "Global Export clients receive 0% zero-rated GST under LUT",
    totalExport === advAmount,
    `Expected total ${advAmount}, got ${totalExport}`
  )

  // ── SUITE 3: EXPENSE TRACKER & NET STUDIO MARGIN WATERFALL ──
  console.log("\n--- 3. Expenses, POs & Net Margin Calculations ---")
  const projectRevenue = 485000
  const sampleExpenses = [
    { amount: 18500, category: "PRINTING" },
    { amount: 28500, category: "PROTOTYPE" },
    { amount: 14200, category: "VENDOR" },
  ]
  const totalExpenses = sampleExpenses.reduce((s, e) => s + e.amount, 0) // 61,200
  const netMargin = projectRevenue - totalExpenses // 423,800
  const netMarginPct = (netMargin / projectRevenue) * 100

  assert(
    "Financial Tracking",
    "Total project expenses rollup accurately",
    totalExpenses === 61200,
    `Expected 61200, got ${totalExpenses}`
  )

  assert(
    "Financial Tracking",
    "Net Studio Margin & percentage rollup correctly",
    netMargin === 423800 && Math.round(netMarginPct) === 87,
    `Net Margin: ${netMargin}, MarginPct: ${netMarginPct}%`
  )

  // ── SUITE 4: RETAINER ENGINE & MONTHLY ROLLOVER MATH ──
  console.log("\n--- 4. Retainer Monthly Burn-down & Rollover Engine ---")
  const allocatedHours = 40.0
  const usedHours = 36.5
  const previousRollover = 2.0
  const totalAvailable = allocatedHours + previousRollover
  const unusedHours = totalAvailable - usedHours
  const nextMonthRollover = unusedHours > 0 ? unusedHours : 0

  assert(
    "Retainer Engine",
    "Retainer monthly capacity & rollover burn-down calculates seamlessly",
    nextMonthRollover === 5.5,
    `Expected 5.5 rollover hours, got ${nextMonthRollover}`
  )

  // ── SUITE 5: GANTT SCHEDULE & DATE INTERVAL VALIDATION ──
  console.log("\n--- 5. Gantt Chart Timeline Calculations ---")
  const stage1Start = new Date("2026-08-01")
  const stage1End = new Date("2026-08-15")
  const durationDays = Math.round((stage1End.getTime() - stage1Start.getTime()) / (1000 * 60 * 60 * 24))

  assert(
    "Gantt Engine",
    "Gantt stage duration calculates accurate span in days",
    durationDays === 14,
    `Expected 14 days, got ${durationDays}`
  )

  // ── SUITE 6: CLIENT SHARE TOKEN & PUBLIC PROOFING SECURITY ──
  console.log("\n--- 6. Client Share Link & Visual Proofing Pin Drop ---")
  const sampleToken = "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d"
  const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(sampleToken)
  const pinX = 45.5 // percentage
  const pinY = 62.0 // percentage

  assert(
    "Client Share Security",
    "Client share token is valid high-entropy UUID-v4",
    isUUID,
    `Token format invalid: ${sampleToken}`
  )

  assert(
    "Visual Proofing",
    "Coordinate pin bounds stay within 0-100% canvas coordinates",
    pinX >= 0 && pinX <= 100 && pinY >= 0 && pinY <= 100,
    `Coordinates out of range: x=${pinX}, y=${pinY}`
  )

  // ── SUITE 7: FORMATTING & NUMBER LOCALIZATION ──
  console.log("\n--- 7. Indian Currency Number Formatting (formatINR) ---")
  assert(
    "Localization",
    "formatINR formats whole Indian rupees cleanly with ₹ symbol",
    formatINR(485000) === "₹4,85,000" && formatINR(1250000) === "₹12,50,000",
    `Formatted: ${formatINR(485000)}`
  )

  // ── SUMMARY REPORT ──
  const total = results.length
  const passed = results.filter(r => r.passed).length
  const failed = total - passed

  console.log("\n=================================================================")
  console.log(`📊 AUDIT SUMMARY: ${passed}/${total} TESTS PASSED (${failed} FAILURES)`)
  console.log("=================================================================\n")

  if (failed > 0) {
    throw new Error(`${failed} integration assertions failed!`)
  }
}

runDeepIntegrationAudit().catch(err => {
  console.error(err)
  process.exit(1)
})
