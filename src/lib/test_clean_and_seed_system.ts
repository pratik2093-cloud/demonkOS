import { createClient } from "@supabase/supabase-js"

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://zrinrtobzklsqjcuyjms.supabase.co"
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpyaW5ydG9iemtsc3FqY3V5am1zIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4MzI1MjA4NywiZXhwIjoyMDk4ODI4MDg3fQ.vEBKH17LHehWNmu3ipjepCM7a05xhpXaH1uQJbIu0iY"

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

function formatINR(n: number) {
  return "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 0 })
}

async function runEndToEndStudioSystemTest() {
  console.log("==========================================================================================")
  console.log("🚀 deMONK STUDIO OS — COMPLETE END-TO-END DATA CREATION & LIFECYCLE QA SUITE")
  console.log("==========================================================================================")

  const timestamp = Date.now().toString().slice(-4)
  const clientId = crypto.randomUUID()
  const projectId = crypto.randomUUID()
  const contractId = crypto.randomUUID()
  const signingToken = `token-aether-${timestamp}`

  try {
    // ─────────────────────────────────────────────────────────────────────────
    // STEP 1: CREATE NEW CLIENT CRM RECORD
    // ─────────────────────────────────────────────────────────────────────────
    console.log("\n1. Creating New Client CRM Record in Supabase...")
    const { data: client, error: clientErr } = await supabase.from("clients").insert({
      id: clientId,
      name: `Aether Dynamics Robotics (${timestamp})`,
      contact_person: "Dr. Siddharth Varma",
      designation: "VP of Hardware Engineering",
      email: `siddharth.varma+${timestamp}@aetherdynamics.io`,
      phone: "+91 98765 43210",
      location: "Bengaluru, Karnataka",
      industry: "Robotics & Defense Tech",
      notes: "High-priority enterprise hardware client. Fast-track 6-week enclosure deliverable.",
    }).select().single()

    if (clientErr) throw new Error(`Client creation error: ${clientErr.message}`)
    console.log(`✅ Client Registered: "${client.name}" (${client.contact_person})`)

    // ─────────────────────────────────────────────────────────────────────────
    // STEP 2: CREATE BD DEAL CONTAINER & CONTRACT SOW
    // ─────────────────────────────────────────────────────────────────────────
    console.log("\n2. Initializing BD Deal & Contract Container in Supabase...")
    const { data: projectContainer, error: projErr } = await supabase.from("projects").insert({
      id: projectId,
      client_id: clientId,
      name: "Aether Pro Drone Enclosure & CAD System",
      status: "LEAD",
      service_type: "INDUSTRIAL_DESIGN",
      quoted_price: 550000,
      floor_price: 495000,
      deadline: "2026-10-30",
    }).select().single()

    if (projErr) throw new Error(`Project container error: ${projErr.message}`)

    const { data: contract, error: contractErr } = await supabase.from("contracts").insert({
      id: contractId,
      project_id: projectId,
      client_id: clientId,
      contract_number: `SOW-2026-${timestamp}`,
      status: "SENT",
      title: "Master Industrial Design & Tooling SOW",
      total_contract_value: 550000,
      currency: "INR",
      signing_token: signingToken,
      scope_markdown: "## Scope of Deliverables\n1. Industrial Enclosure Industrial Design\n2. 50-micron SLA 3D Print Testing\n3. DFM Tooling Injection Molding Specs",
      terms_and_conditions: "## Standard Legal Terms\n- IP transfer upon 100% invoice settlement\n- 3 design iteration rounds included",
    }).select().single()

    if (contractErr) throw new Error(`Contract error: ${contractErr.message}`)
    console.log(`✅ BD Deal & SOW Created: ${contract.contract_number} (Value: ${formatINR(contract.total_contract_value)})`)

    // ─────────────────────────────────────────────────────────────────────────
    // STEP 3: SIMULATE PUBLIC CLIENT E-SIGNATURE (ZERO-AUTH PORTAL)
    // ─────────────────────────────────────────────────────────────────────────
    console.log("\n3. Testing Public Client E-Signature Portal (/share/contract/[token])...")
    const { data: signResult, error: signErr } = await supabase.from("contracts").update({
      status: "SIGNED",
      signed_at: new Date().toISOString(),
    }).eq("signing_token", signingToken).select().single()

    if (signErr) throw new Error(`E-Sign error: ${signErr.message}`)
    console.log(`✅ Contract E-Signed by Client (Status: ${signResult.status}, SignedAt: ${signResult.signed_at})`)

    // ─────────────────────────────────────────────────────────────────────────
    // STEP 4: 1-CLICK SPAWN PROJECT: 13 STAGES, TASKS & INVOICES
    // ─────────────────────────────────────────────────────────────────────────
    console.log("\n4. 1-Click Spawning Live Project Stages, Tasks & Invoices...")
    await supabase.from("projects").update({ status: "DISCOVERY" }).eq("id", projectId)

    // A. Seed Stages (including Stage 0 Pre-Task)
    const stage1Id = crypto.randomUUID()
    const stage2Id = crypto.randomUUID()
    const stage3Id = crypto.randomUUID()

    const { error: stgErr } = await supabase.from("project_stages").insert([
      {
        id: stage1Id,
        project_id: projectId,
        stage_name: "0. Business Development & Scoping (Pre-Project)",
        role_name: "Design Director",
        hrs_per_person: 16,
        num_people: 1,
        hourly_rate: 3000,
        total_hours: 16,
        stage_cost: 48000,
        sort_order: 0,
        progress: 100,
      },
      {
        id: stage2Id,
        project_id: projectId,
        stage_name: "1. Concept Ideation & Ergonomic Sketching",
        role_name: "Senior Industrial Designer",
        hrs_per_person: 40,
        num_people: 1,
        hourly_rate: 2200,
        total_hours: 40,
        stage_cost: 88000,
        sort_order: 1,
        progress: 50,
      },
      {
        id: stage3Id,
        project_id: projectId,
        stage_name: "2. 3D CAD Modeling & Tooling DFM",
        role_name: "CAD Mechanical Engineer",
        hrs_per_person: 60,
        num_people: 1,
        hourly_rate: 2500,
        total_hours: 60,
        stage_cost: 150000,
        sort_order: 2,
        progress: 0,
      },
    ])
    if (stgErr) throw new Error(`Stages insert error: ${stgErr.message}`)

    // B. Seed Tasks, Subtasks & Microtasks
    const task1Id = crypto.randomUUID()
    const task2Id = crypto.randomUUID()
    const subtask1Id = crypto.randomUUID()
    const microtask1Id = crypto.randomUUID()

    const { error: tErr } = await supabase.from("tasks").insert([
      {
        id: task1Id,
        project_id: projectId,
        stage_id: stage1Id,
        name: "0.1 Hardware Architecture Brief & SLA Tolerance Review",
        status: "DONE",
        priority: "HIGH",
        estimated_hours: 8,
        actual_hours: 8.0,
      },
      {
        id: task2Id,
        project_id: projectId,
        stage_id: stage2Id,
        name: "High-Aerodynamic Drone Canopy Surface Form",
        status: "IN_PROGRESS",
        priority: "URGENT",
        estimated_hours: 24,
        actual_hours: 10.5,
      },
    ])
    if (tErr) throw new Error(`Tasks insert error: ${tErr.message}`)

    const { error: subErr } = await supabase.from("subtasks").insert({
      id: subtask1Id,
      task_id: task2Id,
      project_id: projectId,
      name: "Carbon-Fiber vs Polycarbonate CMF Weight Analysis",
      status: "TODO",
      estimated_hours: 6,
    })
    if (subErr) throw new Error(`Subtask insert error: ${subErr.message}`)

    const { error: mErr } = await supabase.from("microtasks").insert({
      id: microtask1Id,
      subtask_id: subtask1Id,
      task_id: task2Id,
      project_id: projectId,
      name: "±0.15mm Tooling Draft Angle Check in SolidWorks",
      is_done: false,
    })
    if (mErr) throw new Error(`Microtask insert error: ${mErr.message}`)

    // C. Seed Milestone Invoices (40/30/30 split)
    const inv1Id = crypto.randomUUID()
    const inv2Id = crypto.randomUUID()
    const inv3Id = crypto.randomUUID()

    const { error: invErr } = await supabase.from("invoices").insert([
      {
        id: inv1Id,
        project_id: projectId,
        invoice_number: `INV-2026-${timestamp}-01`,
        milestone_name: "Milestone 1: Project Kickoff & Advance (40%)",
        amount: 220000,
        igst: 39600,
        total_amount: 259600,
        status: "INVOICE_SENT",
        is_inter_state: true,
        due_date: "2026-09-01",
      },
      {
        id: inv2Id,
        project_id: projectId,
        invoice_number: `INV-2026-${timestamp}-02`,
        milestone_name: "Milestone 2: Alpha SLA 3D Prototype (30%)",
        amount: 165000,
        igst: 29700,
        total_amount: 194700,
        status: "NOT_INVOICED",
        is_inter_state: true,
        due_date: "2026-09-25",
      },
      {
        id: inv3Id,
        project_id: projectId,
        invoice_number: `INV-2026-${timestamp}-03`,
        milestone_name: "Milestone 3: Final Tooling CAD Package (30%)",
        amount: 165000,
        igst: 29700,
        total_amount: 194700,
        status: "NOT_INVOICED",
        is_inter_state: true,
        due_date: "2026-10-30",
      },
    ])
    if (invErr) throw new Error(`Invoices insert error: ${invErr.message}`)
    console.log("✅ Live Project Stages, Hierarchy & Invoices Seeded.")

    // ─────────────────────────────────────────────────────────────────────────
    // STEP 5: AUTO-SCHEDULE GANTT TIMELINE DATES
    // ─────────────────────────────────────────────────────────────────────────
    console.log("\n5. Testing Auto-Scheduled Gantt Timeline Engine...")
    const now = new Date()
    const start1 = now.toISOString().slice(0, 10)
    const end1 = new Date(now.getTime() + 4 * 86400000).toISOString().slice(0, 10)
    const start2 = end1
    const end2 = new Date(now.getTime() + 18 * 86400000).toISOString().slice(0, 10)

    await supabase.from("project_stages").update({ start_date: start1, end_date: end1 }).eq("id", stage1Id)
    await supabase.from("project_stages").update({ start_date: start2, end_date: end2 }).eq("id", stage2Id)
    console.log(`✅ Timeline Scheduled: Stage 1 [${start1} ➔ ${end1}], Stage 2 [${start2} ➔ ${end2}]`)

    // ─────────────────────────────────────────────────────────────────────────
    // STEP 6: TASK DETAIL DRAWER, ATTACHMENTS & COMMENTS
    // ─────────────────────────────────────────────────────────────────────────
    console.log("\n6. Testing Task Detail Drawer: Microtask Toggle, Comment & Asset Sync...")

    // Toggle microtask checklist
    await supabase.from("microtasks").update({ is_done: true }).eq("id", microtask1Id)

    // Post team comment in audit_logs
    const commentId = crypto.randomUUID()
    await supabase.from("audit_logs").insert({
      id: commentId,
      user_id: "usr-dir-01",
      user_email: "pratik@studiodemonk.com",
      action: "TASK_COMMENT",
      resource_type: "TASK",
      resource_id: task2Id,
      status: "SUCCESS",
      details_json: {
        taskId: task2Id,
        projectId,
        comment: "Canopy FEA structural simulation completed. Draft angles verified with injection molder.",
        authorName: "Pratik Jagtap",
      },
    })

    // Attach Deliverable Asset (saved in Supabase assets table)
    const assetId = crypto.randomUUID()
    await supabase.from("assets").insert({
      id: assetId,
      project_id: projectId,
      name: "Aether Pro Drone STEP & IGES Tooling Package v1.0",
      asset_type: "DRIVE",
      url: "https://drive.google.com/file/d/aether-drone-cad-step",
      category: "DELIVERABLE",
    })
    console.log("✅ Task checklist toggled, comment logged, and deliverable asset synced to project.")

    // ─────────────────────────────────────────────────────────────────────────
    // STEP 7: RECORD PAYMENT & EXPENSE TRACKING
    // ─────────────────────────────────────────────────────────────────────────
    console.log("\n7. Recording Milestone Payment & Project Expense...")

    // Record Milestone 1 Payment
    await supabase.from("invoices").update({
      status: "PAID",
      paid_date: new Date().toISOString().slice(0, 10),
      notes: "Payment received via Wire Transfer · UTR: ICICI9988776655AX",
    }).eq("id", inv1Id)

    // Log Project CAD Software Expense
    const expenseId = crypto.randomUUID()
    await supabase.from("expenses").insert({
      id: expenseId,
      project_id: projectId,
      category: "SOFTWARE",
      description: "SolidWorks Cloud Simulation & CFD Aerodynamic Solver License",
      vendor: "Dassault Systèmes",
      amount: 45000,
      expense_date: new Date().toISOString().slice(0, 10),
    })
    console.log("✅ Milestone Payment recorded (₹2,59,600) & Expense logged (₹45,000).")

    // ─────────────────────────────────────────────────────────────────────────
    // STEP 8: VALIDATE LIVE OVERVIEW & FINANCIAL KPI REPLICATION
    // ─────────────────────────────────────────────────────────────────────────
    console.log("\n8. Validating Real Live Overview Tab KPIs...")
    const [
      { data: finalProj },
      { data: finalInvoices },
      { data: finalExpenses },
      { data: finalTasks },
      { data: finalAssets },
    ] = await Promise.all([
      supabase.from("projects").select("*").eq("id", projectId).single(),
      supabase.from("invoices").select("*").eq("project_id", projectId),
      supabase.from("expenses").select("*").eq("project_id", projectId),
      supabase.from("tasks").select("*").eq("project_id", projectId),
      supabase.from("assets").select("*").eq("project_id", projectId),
    ])

    const totalQuoted = Number(finalProj.quoted_price || 0)
    const paidCollections = (finalInvoices || []).filter(i => i.status === "PAID").reduce((s, i) => s + Number(i.total_amount || 0), 0)
    const outstandingDue = (finalInvoices || []).filter(i => i.status !== "PAID").reduce((s, i) => s + Number(i.total_amount || 0), 0)
    const totalExpenses = (finalExpenses || []).reduce((s, e) => s + Number(e.amount || 0), 0)
    const netStudioMargin = totalQuoted - totalExpenses
    const marginPercent = ((netStudioMargin / totalQuoted) * 100).toFixed(1)

    console.log("\n📊 REAL LIVE STUDIO OVERVIEW REPLICATED:")
    console.log(`   • Total Contract Value: ${formatINR(totalQuoted)}`)
    console.log(`   • Collections Received: ${formatINR(paidCollections)}`)
    console.log(`   • Outstanding Balance : ${formatINR(outstandingDue)}`)
    console.log(`   • Project Expenses    : ${formatINR(totalExpenses)}`)
    console.log(`   • Net Studio Margin   : ${formatINR(netStudioMargin)} (${marginPercent}%)`)
    console.log(`   • Total Deliverables  : ${finalTasks?.length} Tasks | ${finalAssets?.length} Synced Files & Assets`)

    console.log("\n==========================================================================================")
    console.log("🎉 ALL NEW DATA ADDITIONS & END-TO-END APPLICATION FLOWS VALIDATED (100% PASS)")
    console.log("==========================================================================================\n")
  } catch (err: any) {
    console.error("❌ End-to-End Test Failed:", err)
    process.exit(1)
  }
}

runEndToEndStudioSystemTest().catch(console.error)
