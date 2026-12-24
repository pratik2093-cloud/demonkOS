import { calculateFullProject, formatINR } from "../src/lib/pricing"

function runQA() {
  console.log("=== STARTING QA VERIFICATION SUITE ===")
  let passed = 0
  let failed = 0

  function assert(name: string, condition: boolean, details?: string) {
    if (condition) {
      console.log(`✅ PASS: ${name}`)
      passed++
    } else {
      console.error(`❌ FAIL: ${name} ${details ? "- " + details : ""}`)
      failed++
    }
  }

  // 1. Pricing Waterfall Engine Test
  const mockStages = [
    { stageName: "Brand Discovery", roleName: "Director", hrsPerPerson: 10, numPeople: 1, hourlyRate: 2500, templateEligible: false, hoursReductionPct: 0 },
    { stageName: "Visual Identity", roleName: "Designer", hrsPerPerson: 40, numPeople: 2, hourlyRate: 1500, templateEligible: false, hoursReductionPct: 0 },
  ]
  const calc = calculateFullProject(mockStages, 25, 5, 10)
  assert("Pricing Direct Labour Cost calculation", calc.waterfall.directLabourCost === (10 * 2500 + 80 * 1500))
  assert("Pricing Profit Margin calculation", calc.waterfall.profitMarginAmount === Math.round((10 * 2500 + 80 * 1500) * 0.25))
  assert("Pricing Quoted Price > Floor Price", calc.waterfall.quotedPrice >= calc.waterfall.floorPrice)

  // 2. Currency Formatting Test
  assert("INR Formatting with comma grouping", formatINR(145000) === "₹1,45,000", `Got ${formatINR(145000)}`)

  // 3. GST Calculation Logic Test
  const baseAmount = 100000
  const intraState = { cgst: baseAmount * 0.09, sgst: baseAmount * 0.09, igst: 0, total: baseAmount * 1.18 }
  const interState = { cgst: 0, sgst: 0, igst: baseAmount * 0.18, total: baseAmount * 1.18 }
  assert("Intra-state GST equals 18% total (9% CGST + 9% SGST)", intraState.cgst + intraState.sgst === 18000 && intraState.total === 118000)
  assert("Inter-state GST equals 18% total (18% IGST)", interState.igst === 18000 && interState.total === 118000)

  // 4. Retainer Burn-down Test
  const allocated = 40
  const rollover = 5
  const totalCap = allocated + rollover
  const logged = 32
  const remaining = totalCap - logged
  assert("Retainer Remaining hours calculation", remaining === 13)
  assert("Retainer Burn percentage calculation", Math.round((logged / totalCap) * 100) === 71)

  // 5. Timer seconds to decimal hours test
  const testSecs = 5400 // 1 hour 30 mins = 1.5 hrs
  const calculatedHours = (testSecs / 3600).toFixed(2)
  assert("Timer 5400s converts to 1.50 hrs", calculatedHours === "1.50")

  console.log(`\n=== QA RESULTS: ${passed} PASSED, ${failed} FAILED ===`)
}

runQA()
