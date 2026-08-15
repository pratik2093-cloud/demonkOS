/**
 * deMONK Studio OS — Pricing Formula Engine
 * 
 * Implements the exact waterfall from PRD Section 3:
 * Direct Labour Cost → Margin → Base Cost → Commission → Final Cost → Buffer → Quoted Price
 * 
 * Verified: Rs.90,600 → Rs.1,67,428.80
 */

export interface StageInput {
  id?: string
  stageName: string
  roleName: string
  hrsPerPerson: number
  numPeople: number
  hourlyRate: number
  sortOrder?: number
}

export interface StageCalculated extends StageInput {
  totalHours: number
  stageCost: number
}

export interface PricingWaterfall {
  directLabourCost: number
  profitMarginPct: number
  profitMarginAmount: number
  projectBaseCost: number
  commissionPct: number
  commissionAmount: number
  finalCostBeforeNeg: number
  negotiationBufferPct: number
  quotedPrice: number
  floorPrice: number
}

export interface RoleRollupRow {
  roleName: string
  totalHours: number
  hourlyRate: number
  totalCost: number
  pctOfDirectCost: number
}

export interface PricingResult {
  stages: StageCalculated[]
  waterfall: PricingWaterfall
  roleRollup: RoleRollupRow[]
  hoursMatch: boolean
  costMatches: boolean
  totalHours: number
}

// ─────────────────────────────────────────
// Stage-Level Calculations
// ─────────────────────────────────────────

/**
 * Calculate total hours and cost for a single stage.
 * 
 * totalHours = hrsPerPerson × numPeople
 * stageCost  = totalHours × hourlyRate
 */
export function calculateStage(stage: StageInput): StageCalculated {
  const totalHours = stage.hrsPerPerson * stage.numPeople
  const stageCost = totalHours * stage.hourlyRate
  return { ...stage, totalHours, stageCost }
}

/**
 * Calculate all stages.
 */
export function calculateAllStages(stages: StageInput[]): StageCalculated[] {
  return stages.map(calculateStage)
}

// ─────────────────────────────────────────
// Pricing Waterfall (PRD Section 3, exact formula sequence)
// ─────────────────────────────────────────

/**
 * Run the full pricing waterfall.
 * 
 * Step 1: Direct Labour Cost = SUM(Stage Costs)
 * Step 2: Profit Margin Amount = Direct Labour Cost × Margin %
 * Step 3: Project Base Cost = Direct Labour Cost + Profit Margin Amount
 * Step 4: Commission Amount = Project Base Cost × Commission %
 * Step 5: Final Cost Before Negotiation = Project Base Cost + Commission Amount
 * Step 6: Quoted Price = Final Cost Before Negotiation × (1 + Negotiation Buffer %)
 * Step 7: Floor Price = Final Cost Before Negotiation
 * 
 * Verification:
 *   90,600 × 0.40 = 36,240
 *   90,600 + 36,240 = 1,26,840
 *   1,26,840 × 0.10 = 12,684
 *   1,26,840 + 12,684 = 1,39,524
 *   1,39,524 × 1.20 = 1,67,428.80 ✓
 */
export function calculateWaterfall(
  stages: StageCalculated[],
  profitMarginPct: number,    // e.g. 40 (not 0.40)
  commissionPct: number,       // e.g. 10
  negotiationBufferPct: number // e.g. 20
): PricingWaterfall {
  // Step 1
  const directLabourCost = stages.reduce((sum, s) => sum + s.stageCost, 0)

  // Step 2
  const profitMarginAmount = directLabourCost * (profitMarginPct / 100)

  // Step 3
  const projectBaseCost = directLabourCost + profitMarginAmount

  // Step 4
  const commissionAmount = projectBaseCost * (commissionPct / 100)

  // Step 5
  const finalCostBeforeNeg = projectBaseCost + commissionAmount

  // Step 6
  const quotedPrice = finalCostBeforeNeg * (1 + negotiationBufferPct / 100)

  // Step 7
  const floorPrice = finalCostBeforeNeg

  return {
    directLabourCost,
    profitMarginPct,
    profitMarginAmount,
    projectBaseCost,
    commissionPct,
    commissionAmount,
    finalCostBeforeNeg,
    negotiationBufferPct,
    quotedPrice,
    floorPrice,
  }
}

// ─────────────────────────────────────────
// Role-Wise Rollup (Panel 4)
// ─────────────────────────────────────────

/**
 * Aggregate stage data by role for the cross-check audit table.
 */
export function calculateRoleRollup(stages: StageCalculated[]): RoleRollupRow[] {
  const roleMap = new Map<string, { totalHours: number; hourlyRate: number; totalCost: number }>()

  for (const stage of stages) {
    const existing = roleMap.get(stage.roleName)
    if (existing) {
      existing.totalHours += stage.totalHours
      existing.totalCost += stage.stageCost
      // hourlyRate should be same per role — keep first found
    } else {
      roleMap.set(stage.roleName, {
        totalHours: stage.totalHours,
        hourlyRate: stage.hourlyRate,
        totalCost: stage.stageCost,
      })
    }
  }

  const directLabourCost = Array.from(roleMap.values()).reduce((s, r) => s + r.totalCost, 0)

  return Array.from(roleMap.entries()).map(([roleName, data]) => ({
    roleName,
    totalHours: data.totalHours,
    hourlyRate: data.hourlyRate,
    totalCost: data.totalCost,
    pctOfDirectCost: directLabourCost > 0 ? (data.totalCost / directLabourCost) * 100 : 0,
  }))
}

// ─────────────────────────────────────────
// Full Calculation (all panels)
// ─────────────────────────────────────────

export function calculateFullProject(
  stageInputs: StageInput[],
  profitMarginPct: number,
  commissionPct: number,
  negotiationBufferPct: number
): PricingResult {
  const stages = calculateAllStages(stageInputs)
  const waterfall = calculateWaterfall(stages, profitMarginPct, commissionPct, negotiationBufferPct)
  const roleRollup = calculateRoleRollup(stages)

  const totalHours = stages.reduce((s, st) => s + st.totalHours, 0)

  // Validation: hours from rollup should match stage total
  const rollupHours = roleRollup.reduce((s, r) => s + r.totalHours, 0)
  const hoursMatch = Math.abs(rollupHours - totalHours) < 0.01

  // Validation: cost from rollup should match direct labour cost
  const rollupCost = roleRollup.reduce((s, r) => s + r.totalCost, 0)
  const costMatches = Math.abs(rollupCost - waterfall.directLabourCost) < 0.01

  return { stages, waterfall, roleRollup, hoursMatch, costMatches, totalHours }
}

// ─────────────────────────────────────────
// Brand Identity Tier-Based Margin
// ─────────────────────────────────────────

/**
 * Get the margin % for Brand Identity based on collateral tier.
 * PRD Section 3: 6→40%, 8→30%, 16→30%, 40→20%
 */
export function getBrandMarginByTier(collateralCount: number): number {
  if (collateralCount <= 6) return 40
  if (collateralCount <= 8) return 30
  if (collateralCount <= 16) return 30
  return 20
}

// ─────────────────────────────────────────
// Currency Formatting
// ─────────────────────────────────────────

/**
 * Format a number as Indian Rupees with lakhs/crores notation.
 */
export function formatINR(amount: number): string {
  const isWhole = Number.isInteger(amount) || amount % 1 === 0
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: isWhole ? 0 : 2,
    maximumFractionDigits: isWhole ? 0 : 2,
  }).format(amount)
}

/**
 * Format a number with Indian numbering system (no currency symbol).
 */
export function formatIndianNumber(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)
}

// ─────────────────────────────────────────
// GST Calculation
// ─────────────────────────────────────────

export function calculateGST(
  subtotal: number,
  isInterState: boolean
): { cgst: number; sgst: number; igst: number; total: number } {
  if (isInterState) {
    const igst = subtotal * 0.18
    return { cgst: 0, sgst: 0, igst, total: subtotal + igst }
  } else {
    const cgst = subtotal * 0.09
    const sgst = subtotal * 0.09
    return { cgst, sgst, igst: 0, total: subtotal + cgst + sgst }
  }
}

// ─────────────────────────────────────────
// Variance Colour Coding (PRD Section 6)
// ─────────────────────────────────────────

export type VarianceStatus = 'GREEN' | 'YELLOW' | 'RED'

/**
 * Determine variance status for timelog display.
 * GREEN: within ±10%
 * YELLOW: 10-20% over
 * RED: >20% over
 */
export function getVarianceStatus(estimated: number, logged: number): VarianceStatus {
  if (estimated === 0) return logged === 0 ? 'GREEN' : 'RED'
  const variancePct = ((logged - estimated) / estimated) * 100
  if (variancePct <= 10) return 'GREEN'
  if (variancePct <= 20) return 'YELLOW'
  return 'RED'
}
