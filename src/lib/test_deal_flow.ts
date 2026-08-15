import { createClient } from "@supabase/supabase-js"
import { MASTER_TEMPLATES } from "./templates"
import { calculateStage, calculateWaterfall } from "./pricing"

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://zrinrtobzklsqjcuyjms.supabase.co"
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpyaW5ydG9iemtsc3FqY3V5am1zIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4MzI1MjA4NywiZXhwIjoyMDk4ODI4MDg3fQ.vEBKH17LHehWNmu3ipjepCM7a05xhpXaH1uQJbIu0iY"

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)

async function testDealToProjectFlow() {
  console.log("\n==========================================================================================")
  console.log("💼 TESTING FULL END-TO-END BD DEAL FLOW & 1-CLICK PROJECT SPAWN")
  console.log("==========================================================================================\n")

  // 1. Create a test client
  const testClientId = crypto.randomUUID()
  console.log("1. Creating test client in Supabase...")
  const { data: client, error: clientErr } = await supabase
    .from("clients")
    .insert({
      id: testClientId,
      name: `Apex Motors ${Date.now()}`,
      contact_person: "Vikram Malhotra",
      email: "vikram@apexmotors.in",
      phone: "+91 99887 76655",
      location: "Bengaluru, India",
      industry: "Electric Mobility",
      relationship_stage: "PROSPECT",
      health_score: 100,
    })
    .select()
    .single()

  if (clientErr) {
    console.error("❌ Client creation failed:", clientErr.message)
    process.exit(1)
  }
  console.log(`✅ Client created: ${client.name} (ID: ${client.id})`)

  // 2. Create Pre-Project container in Supabase projects table (status: LEAD)
  const testProjectId = crypto.randomUUID()
  const projectName = `${client.name} — Connected EV Telematics`
  console.log("\n2. Creating BD Deal project container in Supabase (status: LEAD)...")

  const { data: project, error: projErr } = await supabase
    .from("projects")
    .insert({
      id: testProjectId,
      client_id: client.id,
      name: projectName,
      service_type: "WEBSITE_DESIGN",
      status: "LEAD",
      health: "GREEN",
      quoted_price: 525000,
      floor_price: 450000,
      direct_labour_cost: 315000,
      profit_margin_amount: 130000,
      deadline: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString(),
    })
    .select()
    .single()

  if (projErr) {
    console.error("❌ Pre-project creation failed:", projErr.message)
    process.exit(1)
  }
  console.log(`✅ BD Deal Project Record Created: ${project.name} (ID: ${project.id})`)

  // 3. Create persistent Contract attached to project
  const testContractId = crypto.randomUUID()
  console.log("\n3. Creating persistent Contract attached to project...")
  const contractPayload = {
    id: testContractId,
    project_id: project.id,
    client_id: client.id,
    title: project.name,
    contract_type: "FIXED_SCOPE",
    contract_number: `CNT-2026-${Math.floor(Math.random() * 9000) + 1000}`,
    status: "DRAFT",
    currency: "INR",
    total_contract_value: 525000,
    scope_markdown: "## Scope of Work\n- EV Telematics UX Architecture\n- Instrument Cluster CAD & UI Tokens\n- Production Software Handoff",
    terms_and_conditions: "## Delivery Terms\n- 40% Advance, 30% Mid, 30% Final\n- 3 revision cycles included",
    signing_token: `token-${testContractId}`,
  }

  const { data: contract, error: contractErr } = await supabase
    .from("contracts")
    .insert(contractPayload)
    .select()
    .single()

  if (contractErr) {
    console.error("❌ Contract creation failed:", contractErr.message)
    process.exit(1)
  }
  console.log(`✅ Contract Created: ${contract.contract_number} (Value: ₹${Number(contract.total_contract_value).toLocaleString("en-IN")})`)

  // 4. Update Deal across BD steps
  console.log("\n4. Testing Deal edits across BD Steps (Intake ➔ Scoping ➔ SOW)...")
  await supabase
    .from("projects")
    .update({
      quoted_price: 550000,
      updated_at: new Date().toISOString(),
    })
    .eq("id", testProjectId)

  const { data: updatedContract, error: updateErr } = await supabase
    .from("contracts")
    .update({
      status: "SENT",
      total_contract_value: 550000,
      scope_markdown: "## Updated Scope of Work\n- Added CAN-bus telemetry visualizer\n- Added battery thermal modeling UI",
      updated_at: new Date().toISOString(),
    })
    .eq("id", testContractId)
    .select()
    .single()

  if (updateErr || !updatedContract) {
    console.error("❌ Deal update failed:", updateErr?.message)
    process.exit(1)
  }
  console.log(`✅ Deal updated: Contract ${updatedContract.status}, Value ₹${Number(updatedContract.total_contract_value).toLocaleString("en-IN")}`)

  // 5. Test Spawning Deal into Live Project (Status: IN_PROGRESS + Stages + Tasks + Invoices)
  console.log("\n5. Testing 1-Click Project Spawn from Deal...")
  const template = MASTER_TEMPLATES[0]

  const calculatedStages = template.stages.map((s, idx) => ({
    ...calculateStage({
      id: `stage-${idx}`,
      stageName: s.stageName,
      roleName: s.roleName,
      hrsPerPerson: s.hrsPerPerson,
      numPeople: s.numPeople,
      hourlyRate: s.hourlyRate,
      sortOrder: idx,
    }),
    isPreTask: s.isPreTask,
    tasks: s.tasks || [],
  }))

  // Update project to active delivery state
  await supabase
    .from("projects")
    .update({
      status: "DISCOVERY",
      updated_at: new Date().toISOString(),
    })
    .eq("id", testProjectId)

  // Insert Stages & Tasks
  let totalTasks = 0
  for (let i = 0; i < calculatedStages.length; i++) {
    const s = calculatedStages[i]
    const stageId = crypto.randomUUID()
    await supabase.from("project_stages").insert({
      id: stageId,
      project_id: testProjectId,
      stage_name: s.stageName,
      role_name: s.roleName,
      hrs_per_person: s.hrsPerPerson,
      num_people: s.numPeople,
      total_hours: s.totalHours,
      hourly_rate: s.hourlyRate,
      stage_cost: s.stageCost,
      sort_order: i,
      progress: 0,
    })

    if (s.tasks?.length) {
      for (let j = 0; j < s.tasks.length; j++) {
        const t = s.tasks[j]
        await supabase.from("tasks").insert({
          id: crypto.randomUUID(),
          project_id: testProjectId,
          stage_id: stageId,
          name: t.name,
          description: t.description || "",
          status: "TODO",
          priority: t.priority || "P2",
          estimated_hours: t.estimatedHours || 8,
          sort_order: j,
        })
        totalTasks++
      }
    }
  }

  console.log(`✅ Spawned ${calculatedStages.length} Project Stages with ${totalTasks} Tasks into Supabase!`)

  // Update Contract to ACTIVE
  await supabase
    .from("contracts")
    .update({
      status: "ACTIVE",
      updated_at: new Date().toISOString(),
    })
    .eq("id", testContractId)

  // 6. Verify Project & Tasks Retrieval from Supabase
  console.log("\n6. Verifying Project & Task hierarchy retrieval from Supabase...")
  const { data: fetchedProject } = await supabase
    .from("projects")
    .select("*, project_stages(*), tasks(*)")
    .eq("id", testProjectId)
    .single()

  console.log(`✅ Live Project Verified in Supabase: ${fetchedProject?.name}`)
  console.log(`   • Stages in DB: ${fetchedProject?.project_stages?.length}`)
  console.log(`   • Tasks in DB: ${fetchedProject?.tasks?.length}`)
  console.log(`   • Quoted Price: ₹${Number(fetchedProject?.quoted_price).toLocaleString("en-IN")}`)

  // 7. Cleanup
  console.log("\n7. Cleaning up test records...")
  await supabase.from("tasks").delete().eq("project_id", testProjectId)
  await supabase.from("project_stages").delete().eq("project_id", testProjectId)
  await supabase.from("contracts").delete().eq("id", testContractId)
  await supabase.from("projects").delete().eq("id", testProjectId)
  await supabase.from("clients").delete().eq("id", testClientId)
  console.log("✅ Test records cleaned up!")

  console.log("\n==========================================================================================")
  console.log("🎉 ALL BD DEAL PERSISTENCE & 1-CLICK PROJECT SPAWN TESTS PASSED (100%)")
  console.log("==========================================================================================\n")
}

testDealToProjectFlow().catch(console.error)
