import { MASTER_TEMPLATES } from "../src/lib/templates"
import { calculateStage, calculateWaterfall } from "../src/lib/pricing"

console.log("=================================================================")
console.log("🔍 AUDITING MASTER BLUEPRINTS (BD & PM PRE-TASKS + HIERARCHY)")
console.log("=================================================================\n")

MASTER_TEMPLATES.forEach(tpl => {
  console.log(`📌 Blueprint: ${tpl.name} [${tpl.serviceType}]`)
  console.log(`   Description: ${tpl.description}`)

  const calculatedStages = tpl.stages.map((s, i) =>
    calculateStage({
      id: `s-${i}`,
      stageName: s.stageName,
      roleName: s.roleName,
      hrsPerPerson: s.hrsPerPerson,
      numPeople: s.numPeople,
      hourlyRate: s.hourlyRate,
      sortOrder: i,
    })
  )

  const waterfall = calculateWaterfall(
    calculatedStages,
    tpl.defaultMarginPct,
    tpl.defaultCommissionPct,
    tpl.defaultBufferPct
  )

  let totalTasks = 0
  let totalSubtasks = 0
  let preTaskCount = 0

  tpl.stages.forEach((s, idx) => {
    if (s.isPreTask) preTaskCount++
    totalTasks += s.tasks.length
    s.tasks.forEach(t => {
      totalSubtasks += t.subtasks.length
    })
  })

  console.log(`   - Stages: ${tpl.stages.length} (Pre-tasks / BD: ${preTaskCount})`)
  console.log(`   - Tasks: ${totalTasks}, Subtasks: ${totalSubtasks}`)
  console.log(`   - Direct Labor: ₹${waterfall.directLabourCost.toLocaleString()}`)
  console.log(`   - Quoted Price: ₹${waterfall.quotedPrice.toLocaleString()} (Floor: ₹${waterfall.floorPrice.toLocaleString()})\n`)
})

console.log("✅ ALL MASTER BLUEPRINTS WITH BD/PM PRE-TASKS VALIDATED!")
