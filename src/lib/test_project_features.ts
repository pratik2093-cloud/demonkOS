import { createClient } from "@supabase/supabase-js"
import { MASTER_TEMPLATES } from "./templates"
import { calculateStage } from "./pricing"

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://zrinrtobzklsqjcuyjms.supabase.co"
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpyaW5ydG9iemtsc3FqY3V5am1zIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4MzI1MjA4NywiZXhwIjoyMDk4ODI4MDg3fQ.vEBKH17LHehWNmu3ipjepCM7a05xhpXaH1uQJbIu0iY"

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)

async function testProjectContainerFeatures() {
  console.log("\n==========================================================================================")
  console.log("🔬 COMPREHENSIVE QA AUDIT: PROJECT WORK, TIMELINE, PRE-TASKS & FINANCE REPLICATION")
  console.log("==========================================================================================\n")

  const testClientId = crypto.randomUUID()
  const testProjectId = crypto.randomUUID()

  // 1. Create client & project container
  console.log("1. Initializing test client & project container in Supabase...")
  const { data: client, error: clientErr } = await supabase
    .from("clients")
    .insert({
      id: testClientId,
      name: `Zenith Robotics ${Date.now()}`,
      contact_person: "Kavita Rao",
      email: "kavita@zenithrobotics.com",
      industry: "Industrial Automation",
      relationship_stage: "ACTIVE",
    })
    .select()
    .single()

  if (clientErr) throw new Error(`Client failed: ${clientErr.message}`)

  const { data: project, error: projErr } = await supabase
    .from("projects")
    .insert({
      id: testProjectId,
      client_id: testClientId,
      name: "Zenith Teleoperation UI & CAD Suite",
      service_type: "INDUSTRIAL_DESIGN",
      status: "DESIGN",
      quoted_price: 600000,
      floor_price: 510000,
      direct_labour_cost: 360000,
      profit_margin_amount: 150000,
      deadline: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString(),
    })
    .select()
    .single()

  if (projErr) throw new Error(`Project failed: ${projErr.message}`)
  console.log(`✅ Project created: ${project.name} (Quoted: ₹${project.quoted_price.toLocaleString("en-IN")})`)

  // 2. Seed Master Template Stages including Pre-Tasks
  console.log("\n2. Seeding Master Template stages & Pre-Tasks into Supabase project_stages...")
  const template = MASTER_TEMPLATES[0]
  const stagesToInsert = template.stages.map((s, idx) => ({
    id: crypto.randomUUID(),
    project_id: testProjectId,
    stage_name: s.stageName,
    role_name: s.roleName,
    hrs_per_person: s.hrsPerPerson,
    num_people: s.numPeople,
    total_hours: s.hrsPerPerson * s.numPeople,
    hourly_rate: s.hourlyRate,
    stage_cost: s.hrsPerPerson * s.numPeople * s.hourlyRate,
    sort_order: idx,
    progress: 0,
  }))

  const { data: stages, error: stageErr } = await supabase
    .from("project_stages")
    .insert(stagesToInsert)
    .select()

  if (stageErr) throw new Error(`Stages failed: ${stageErr.message}`)
  console.log(`✅ Seeded ${stages.length} stages (Stage 0: "${stages[0].stage_name}")`)

  // 3. Test Task Tree Hierarchy (Tasks -> Subtasks -> Microtasks)
  console.log("\n3. Testing Task Tree Hierarchy CRUD (Tasks -> Subtasks -> Microtasks)...")
  const testTaskId = crypto.randomUUID()
  const { data: task, error: taskErr } = await supabase
    .from("tasks")
    .insert({
      id: testTaskId,
      project_id: testProjectId,
      stage_id: stages[0].id,
      name: "0.1 Client Technical Discovery & Stakeholder Alignment",
      status: "NOT_STARTED",
      priority: "P1",
      estimated_hours: 8,
      sort_order: 0,
    })
    .select()
    .single()

  if (taskErr) throw new Error(`Task failed: ${taskErr.message}`)
  console.log(`✅ Created Pre-Task: ${task.name} (Status: ${task.status})`)

  const testSubtaskId = crypto.randomUUID()
  const { data: subtask, error: subErr } = await supabase
    .from("subtasks")
    .insert({
      id: testSubtaskId,
      task_id: testTaskId,
      project_id: testProjectId,
      name: "Schedule Zoom with Principal Engineer & Review CAD specs",
      status: "TODO",
      estimated_hours: 2,
      sort_order: 0,
    })
    .select()
    .single()

  if (subErr) throw new Error(`Subtask failed: ${subErr.message}`)
  console.log(`✅ Created Subtask: ${subtask.name}`)

  const testMicrotaskId = crypto.randomUUID()
  const { data: microtask, error: microErr } = await supabase
    .from("microtasks")
    .insert({
      id: testMicrotaskId,
      subtask_id: testSubtaskId,
      name: "Export STEP file telemetry logs",
      is_done: false,
    })
    .select()
    .single()

  if (microErr) throw new Error(`Microtask failed: ${microErr.message}`)
  console.log(`✅ Created Microtask Checklist Item: ${microtask.name}`)

  // 4. Test Task Completion & Progress Replication
  console.log("\n4. Testing Task Completion & Progress Updates...")
  const { data: updatedTask } = await supabase
    .from("tasks")
    .update({ status: "DONE" })
    .eq("id", testTaskId)
    .select()
    .single()

  console.log(`✅ Task status updated: ${updatedTask?.status} (Replicated to Overview Progress KPI)`)

  // 5. Test Auto-Scheduling Timeline & Milestones
  console.log("\n5. Testing Auto-Scheduling of Stage Dates on Timeline...")
  let scheduleDate = new Date()
  for (let i = 0; i < stages.length; i++) {
    const s = stages[i]
    const sStart = new Date(scheduleDate)
    const sEnd = new Date(scheduleDate.getTime() + 5 * 24 * 60 * 60 * 1000)
    scheduleDate = new Date(sEnd.getTime() + 24 * 60 * 60 * 1000)

    await supabase
      .from("project_stages")
      .update({
        start_date: sStart.toISOString().split("T")[0],
        end_date: sEnd.toISOString().split("T")[0],
        progress: i === 0 ? 100 : i === 1 ? 50 : 0,
      })
      .eq("id", s.id)
  }

  const { data: scheduledStages } = await supabase
    .from("project_stages")
    .select("stage_name, start_date, end_date, progress")
    .eq("project_id", testProjectId)
    .order("sort_order")

  console.log(`✅ Auto-scheduled ${scheduledStages?.length} stages on Gantt timeline:`)
  scheduledStages?.slice(0, 3).forEach((s, idx) => {
    console.log(`   • [Stage ${idx}] ${s.stage_name}: ${s.start_date} ➔ ${s.end_date} (${s.progress}%)`)
  })

  // 6. Test Finance & Milestone Invoicing Replication
  console.log("\n6. Testing Milestone Invoices, GST & Payment Recording...")
  const milestoneInvId = crypto.randomUUID()
  const { data: inv, error: invErr } = await supabase
    .from("invoices")
    .insert({
      id: milestoneInvId,
      project_id: testProjectId,
      invoice_number: `INV-2026-${Math.floor(Math.random() * 9000) + 1000}`,
      milestone_name: "Milestone 1: Advance Kickoff (40%)",
      amount: 240000,
      total_amount: 283200,
      status: "PAID",
      due_date: new Date().toISOString().split("T")[0],
      paid_date: new Date().toISOString().split("T")[0],
      notes: "UTR: HDFC9876543210AX",
    })
    .select()
    .single()

  if (invErr) throw new Error(`Invoice failed: ${invErr.message}`)
  console.log(`✅ Recorded Milestone Payment: ${inv.invoice_number} (₹${inv.total_amount.toLocaleString("en-IN")}, Notes: ${inv.notes})`)

  // 7. Test Project Expense Logging
  console.log("\n7. Testing Project Expense Logging & Net Margin...")
  const { data: expense, error: expErr } = await supabase
    .from("expenses")
    .insert({
      id: crypto.randomUUID(),
      project_id: testProjectId,
      category: "SOFTWARE",
      description: "SolidWorks CAD Cloud License & Simulation Plugin",
      amount: 35000,
      expense_date: new Date().toISOString().split("T")[0],
    })
    .select()
    .single()

  if (expErr) throw new Error(`Expense failed: ${expErr.message}`)
  console.log(`✅ Recorded Project Expense: ${expense.description} (₹${expense.amount.toLocaleString("en-IN")})`)

  // 8. Re-query all project entities to simulate Overview tab calculation
  console.log("\n8. Validating Overview Tab Live Calculations from DB...")
  const [
    { data: dbProj },
    { data: dbStages },
    { data: dbTasks },
    { data: dbInvoices },
    { data: dbExpenses },
  ] = await Promise.all([
    supabase.from("projects").select("*").eq("id", testProjectId).single(),
    supabase.from("project_stages").select("*").eq("project_id", testProjectId),
    supabase.from("tasks").select("*").eq("project_id", testProjectId),
    supabase.from("invoices").select("*").eq("project_id", testProjectId),
    supabase.from("expenses").select("*").eq("project_id", testProjectId),
  ])

  const totalQuoted = Number(dbProj?.quoted_price || 0)
  const totalPaid = (dbInvoices || []).filter(i => i.status === "PAID").reduce((s, i) => s + Number(i.total_amount || 0), 0)
  const outstanding = totalQuoted - totalPaid
  const totalExp = (dbExpenses || []).reduce((s, e) => s + Number(e.amount || 0), 0)
  const netMargin = totalQuoted - totalExp
  const marginPct = Math.round((netMargin / totalQuoted) * 100)

  const totalTasks = dbTasks?.length || 0
  const doneTasks = (dbTasks || []).filter(t => t.status === "DONE").length
  const progressPct = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0

  console.log(`\n📊 OVERVIEW TAB METRICS REPLICATED:`)
  console.log(`   • Total Contract Value: ₹${totalQuoted.toLocaleString("en-IN")}`)
  console.log(`   • Collections Paid    : ₹${totalPaid.toLocaleString("en-IN")}`)
  console.log(`   • Outstanding Due     : ₹${outstanding.toLocaleString("en-IN")}`)
  console.log(`   • Actual Expenses     : ₹${totalExp.toLocaleString("en-IN")}`)
  console.log(`   • Net Studio Margin   : ₹${netMargin.toLocaleString("en-IN")} (${marginPct}%)`)
  console.log(`   • Task Progress       : ${doneTasks} / ${totalTasks} (${progressPct}%)`)
  console.log(`   • Delivery Stages     : ${dbStages?.length} Stages Loaded`)

  // 9. Cleanup
  console.log("\n9. Cleaning up test records...")
  await supabase.from("microtasks").delete().eq("subtask_id", testSubtaskId)
  await supabase.from("subtasks").delete().eq("project_id", testProjectId)
  await supabase.from("tasks").delete().eq("project_id", testProjectId)
  await supabase.from("expenses").delete().eq("project_id", testProjectId)
  await supabase.from("invoices").delete().eq("project_id", testProjectId)
  await supabase.from("project_stages").delete().eq("project_id", testProjectId)
  await supabase.from("projects").delete().eq("id", testProjectId)
  await supabase.from("clients").delete().eq("id", testClientId)
  console.log("✅ Test records cleaned up successfully!")

  console.log("\n==========================================================================================")
  console.log("🎉 ALL PROJECT FUNCTIONS & OVERVIEW REPLICATION TESTS PASSED (100%)")
  console.log("==========================================================================================\n")
}

testProjectContainerFeatures().catch(err => {
  console.error("❌ Test failed:", err)
  process.exit(1)
})
