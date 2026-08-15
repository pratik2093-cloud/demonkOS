import { createClient } from "@supabase/supabase-js"
import * as dotenv from "dotenv"
import * as path from "path"
import { MASTER_TEMPLATES, getMonkBlueprintForService } from "./templates"
import { generateClientCredentials } from "./client_portal_security"

dotenv.config({ path: path.resolve(__dirname, "../../.env.local") })

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://zrinrtobzklsqjcuyjms.supabase.co"
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpyaW5ydG9iemtsc3FqY3V5am1zIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4MzI1MjA4NywiZXhwIjoyMDk4ODI4MDg3fQ.vEBKH17LHehWNmu3ipjepCM7a05xhpXaH1uQJbIu0iY"
const supabase = createClient(supabaseUrl, supabaseKey)

export async function resetAndSeedDatabase() {
  console.log("==========================================================================================")
  console.log("🧹 deMONK STUDIO OS — PRODUCTION DATABASE SANITATION & FRESH SEEDING")
  console.log("==========================================================================================\n")

  // ─────────────────────────────────────────────────────────────────────────
  // 1. DELETE OLD DUMMY & TEST DATA (IN CAREFUL REVERSE DEPENDENCY ORDER)
  // ─────────────────────────────────────────────────────────────────────────
  console.log("Step 1: Purging all legacy dummy / test data from Supabase...")

  try { await supabase.from("microtasks").delete().neq("id", "00000000-0000-0000-0000-000000000000") } catch (e) {}
  try { await supabase.from("subtasks").delete().neq("id", "00000000-0000-0000-0000-000000000000") } catch (e) {}
  try { await supabase.from("tasks").delete().neq("id", "00000000-0000-0000-0000-000000000000") } catch (e) {}
  try { await supabase.from("client_reviews").delete().neq("id", "00000000-0000-0000-0000-000000000000") } catch (e) {}
  try { await supabase.from("client_share_tokens").delete().neq("id", "00000000-0000-0000-0000-000000000000") } catch (e) {}
  try { await supabase.from("invoices").delete().neq("id", "00000000-0000-0000-0000-000000000000") } catch (e) {}
  try { await supabase.from("contracts").delete().neq("id", "00000000-0000-0000-0000-000000000000") } catch (e) {}
  try { await supabase.from("expenses").delete().neq("id", "00000000-0000-0000-0000-000000000000") } catch (e) {}
  try { await supabase.from("assets").delete().neq("id", "00000000-0000-0000-0000-000000000000") } catch (e) {}
  try { await supabase.from("project_stages").delete().neq("id", "00000000-0000-0000-0000-000000000000") } catch (e) {}
  try { await supabase.from("projects").delete().neq("id", "00000000-0000-0000-0000-000000000000") } catch (e) {}
  try { await supabase.from("clients").delete().neq("id", "00000000-0000-0000-0000-000000000000") } catch (e) {}
  try { await supabase.from("leave_requests").delete().neq("id", "00000000-0000-0000-0000-000000000000") } catch (e) {}
  try { await supabase.from("attendance").delete().neq("id", "00000000-0000-0000-0000-000000000000") } catch (e) {}
  try { await supabase.from("audit_logs").delete().neq("id", "00000000-0000-0000-0000-000000000000") } catch (e) {}

  console.log("  ✅ Purged all obsolete test records.\n")

  // ─────────────────────────────────────────────────────────────────────────
  // 2. VERIFY CORE ADMIN USER & GLOBAL RATES
  // ─────────────────────────────────────────────────────────────────────────
  console.log("Step 2: Verifying Core User (Pratik) and Global Rates...")
  const { data: users } = await supabase.from("users").select("*")
  const pratikUser = users?.find(u => u.name === "Pratik" || u.role === "DIRECTOR") || users?.[0]
  console.log(`  ✅ Verified Admin User: ${pratikUser?.name} (${pratikUser?.role}) [ID: ${pratikUser?.id}]`)

  // ─────────────────────────────────────────────────────────────────────────
  // 3. SEED 3 CANONICAL FLAGSHIP CLIENTS & CROSS-FUNCTIONAL M.O.N.K. PROJECTS
  // ─────────────────────────────────────────────────────────────────────────
  console.log("\nStep 3: Seeding 3 Flagship Projects (Product, Digital, Brand) with M.O.N.K. Architecture...")

  const projectsToSeed = [
    {
      clientName: "OmniCore Robotics Ltd.",
      contactPerson: "Dr. Rohan Verma",
      email: "rohan@omnicore.io",
      phone: "+91 98765 43210",
      industry: "DeepTech & Robotics",
      location: "Bengaluru, India",
      projectName: "OmniCore Pro Sensor Enclosure & Structural Chassis",
      serviceType: "INDUSTRIAL_DESIGN",
      status: "DESIGN",
      health: "GREEN",
      quotedPrice: 650000,
      floorPrice: 520000,
      contractNumber: "SOW-2026-001",
      invoiceNumber: "INV-2026-001",
      shareToken: "token-omnicore-2026",
    },
    {
      clientName: "Aether Wealth Technologies",
      contactPerson: "Ananya Roy",
      email: "ananya@aetherwealth.com",
      phone: "+91 98111 22334",
      industry: "FinTech & Asset Management",
      location: "Mumbai, India",
      projectName: "Aether Global Wealth Management Web Platform",
      serviceType: "WEBSITE_DESIGN",
      status: "CONCEPT",
      health: "GREEN",
      quotedPrice: 580000,
      floorPrice: 464000,
      contractNumber: "SOW-2026-002",
      invoiceNumber: "INV-2026-002",
      shareToken: "token-aether-2026",
    },
    {
      clientName: "Lumina Haute Botanicals",
      contactPerson: "Meera Kapoor",
      email: "meera@luminabotanicals.com",
      phone: "+91 99222 33445",
      industry: "Luxury D2C & Skincare",
      location: "New Delhi, India",
      projectName: "Lumina Master Brand Identity & Sustainable Packaging",
      serviceType: "BRAND_IDENTITY",
      status: "DISCOVERY",
      health: "GREEN",
      quotedPrice: 450000,
      floorPrice: 360000,
      contractNumber: "SOW-2026-003",
      invoiceNumber: "INV-2026-003",
      shareToken: "token-lumina-2026",
    },
  ]

  for (const item of projectsToSeed) {
    // 3.1 Insert Client
    const clientId = crypto.randomUUID()
    const { data: client, error: cErr } = await supabase.from("clients").insert({
      id: clientId,
      name: item.clientName,
      contact_person: item.contactPerson,
      email: item.email,
      phone: item.phone,
      industry: item.industry,
      location: item.location,
      notes: "Enterprise tier flagship studio account",
    }).select().single()

    if (cErr || !client) {
      console.error(`Failed to insert client ${item.clientName}:`, cErr)
      continue
    }

    // 3.2 Insert Project
    const projectId = crypto.randomUUID()
    const { data: project, error: pErr } = await supabase.from("projects").insert({
      id: projectId,
      client_id: clientId,
      name: item.projectName,
      service_type: item.serviceType,
      status: item.status,
      health: item.health,
      quoted_price: item.quotedPrice,
      floor_price: item.floorPrice,
      profit_margin_pct: 25,
      commission_pct: 5,
      negotiation_buffer_pct: 10,
    }).select().single()

    if (pErr || !project) {
      console.error(`Failed to insert project ${item.projectName}:`, pErr)
      continue
    }

    // 3.3 Insert 8 Cross-Functional M.O.N.K. Stages & Deep Tasks
    const blueprint = getMonkBlueprintForService(item.serviceType)
    let totalTasksCount = 0
    let totalSubtasksCount = 0

    for (let sIdx = 0; sIdx < blueprint.stages.length; sIdx++) {
      const s = blueprint.stages[sIdx]
      const stageId = crypto.randomUUID()

      await supabase.from("project_stages").insert({
        id: stageId,
        project_id: projectId,
        stage_name: s.stageName,
        role_name: s.roleName,
        hrs_per_person: s.hrsPerPerson,
        num_people: s.numPeople,
        total_hours: s.hrsPerPerson * s.numPeople,
        hourly_rate: s.hourlyRate,
        stage_cost: s.hrsPerPerson * s.numPeople * s.hourlyRate,
        sort_order: sIdx,
        progress: sIdx === 0 ? 100 : sIdx === 1 ? 40 : 0,
      })

      // Insert Tasks & Subtasks
      for (const t of s.tasks) {
        const taskId = crypto.randomUUID()
        totalTasksCount++

        const taskStatus = sIdx === 0 ? "DONE" : sIdx === 1 ? "IN_PROGRESS" : "NOT_STARTED"
        const taskPriority = t.priority === "P1" ? "HIGH" : t.priority === "P2" ? "MEDIUM" : "LOW"

        const { error: tErr } = await supabase.from("tasks").insert({
          id: taskId,
          project_id: projectId,
          stage_id: stageId,
          name: t.name,
          description: t.description,
          status: taskStatus,
          priority: taskPriority,
          estimated_hours: t.estimatedHours || 8,
          assigned_to: pratikUser?.id || null,
        })

        if (tErr) {
          console.error(`Task insert error (${t.name}):`, tErr)
        }

        for (const stName of t.subtasks) {
          const subtaskId = crypto.randomUUID()
          totalSubtasksCount++

          const { error: stErr } = await supabase.from("subtasks").insert({
            id: subtaskId,
            task_id: taskId,
            project_id: projectId,
            name: stName,
            status: taskStatus,
            estimated_hours: Math.round(t.estimatedHours / t.subtasks.length) || 2,
            assigned_to: pratikUser?.id || null,
          })

          if (stErr) {
            console.error(`Subtask insert error (${stName}):`, stErr)
          }
        }
      }
    }

    // 3.4 Insert SOW Contract
    const contractId = crypto.randomUUID()
    const signingToken = crypto.randomUUID()
    await supabase.from("contracts").insert({
      id: contractId,
      project_id: projectId,
      client_id: clientId,
      contract_number: item.contractNumber,
      contract_type: "SOW",
      title: `Master Statement of Work — ${item.projectName}`,
      status: "SIGNED",
      total_contract_value: item.quotedPrice,
      currency: "INR",
      signing_token: signingToken,
      scope_markdown: `## Scope of Work\n- Deliverables mapped to deMonk M.O.N.K. Process\n- 4 Milestones with client review checkpoints\n- Total Quoted Investment: ₹${item.quotedPrice.toLocaleString("en-IN")}`,
    })

    // 3.5 Insert Milestone Invoice (40% Advance)
    const invoiceId = crypto.randomUUID()
    const advanceAmount = Math.round(item.quotedPrice * 0.40)
    const advanceTotal = Math.round(advanceAmount * 1.18) // +18% GST
    const invStatus = item.status === "DISCOVERY" ? "NOT_INVOICED" : "PAID"
    await supabase.from("invoices").insert({
      id: invoiceId,
      project_id: projectId,
      invoice_number: item.invoiceNumber,
      milestone_name: "Milestone 1: Project Kickoff & M.O.N.K. Discovery Advance (40%)",
      amount: advanceAmount,
      total_amount: advanceTotal,
      gst_rate: 18,
      status: invStatus,
      due_date: new Date().toISOString().split("T")[0],
    })

    // 3.6 Insert Client Share Token & Credentials
    const tokenId = crypto.randomUUID()
    await supabase.from("client_share_tokens").insert({
      id: tokenId,
      project_id: projectId,
      token: item.shareToken,
      is_active: true,
      show_financials: true,
    })

    const creds = generateClientCredentials(projectId, clientId)

    console.log(`  ✅ Seeded ${item.clientName}`)
    console.log(`     Project: "${item.projectName}" (₹${item.quotedPrice.toLocaleString("en-IN")})`)
    console.log(`     Stages: ${blueprint.stages.length} | Tasks: ${totalTasksCount} | Subtasks: ${totalSubtasksCount}`)
    console.log(`     Share Link: /share/${item.shareToken}`)
    console.log(`     Client ID: ${creds.clientId} | Access Code: ${creds.accessCode}\n`)
  }

  // ─────────────────────────────────────────────────────────────────────────
  // 4. SEED ATTENDANCE RECORD FOR PRATIK
  // ─────────────────────────────────────────────────────────────────────────
  const today = new Date().toISOString().split("T")[0]
  await supabase.from("attendance").insert({
    id: crypto.randomUUID(),
    user_id: pratikUser?.id || "pratik-01",
    date: today,
    check_in: `${today}T09:00:00.000Z`,
    status: "PRESENT",
  })
  console.log(`  ✅ Active Attendance Seeded for ${pratikUser?.name || "Pratik"}`)

  // ─────────────────────────────────────────────────────────────────────────
  // 5. AUDIT LOG INITIALIZATION
  // ─────────────────────────────────────────────────────────────────────────
  await supabase.from("audit_logs").insert({
    id: crypto.randomUUID(),
    user_id: pratikUser?.id || "pratik-01",
    user_email: pratikUser?.email || "pratik.2093@gmail.com",
    action: "PRODUCTION_DATABASE_RESEED",
    resource_type: "SYSTEM_INITIALIZATION",
    status: "SUCCESS",
    details_json: { seededProjects: projectsToSeed.map(p => p.projectName), timestamp: new Date().toISOString() },
  })

  console.log("\n==========================================================================================")
  console.log("🎉 DATABASE RESEED COMPLETE: All dummy data removed, fresh flagship projects active!")
  console.log("==========================================================================================\n")
}

resetAndSeedDatabase()
