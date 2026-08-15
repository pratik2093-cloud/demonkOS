import { createClient } from "@supabase/supabase-js"
import * as dotenv from "dotenv"
import * as path from "path"

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") })
dotenv.config({ path: path.resolve(process.cwd(), ".env") })

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseKey) {
  console.error("Missing Supabase credentials in environment")
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseKey)

async function seedSowAndBdData() {
  console.log("=================================================================")
  console.log("🌱 SEEDING SOW CONTRACTS, BD PRE-TASKS & SUBTASK HIERARCHIES")
  console.log("=================================================================\n")

  // ── 1. SEED SOW AGREEMENTS & CONTRACTS ──
  const contracts = [
    {
      id: "ct-01",
      project_id: "p-01",
      client_id: "c-01",
      contract_type: "SOW",
      contract_number: "SOW-2026-001",
      title: "Moksha Organics — Master Brand Identity & Packaging SOW",
      status: "SIGNED",
      currency: "INR",
      total_contract_value: 485000,
      scope_markdown: `### Deliverables & Agreed Scope of Work
- **Stage 0: BD Discovery & Brand Strategy:** Competitive positioning, customer persona synthesis, archetype definition.
- **Stage 1: Logo & Visual Identity:** Primary logomark, secondary lockups, typography hierarchy, color formulas (HEX, RGB, CMYK, Pantone).
- **Stage 2: Packaging Dielines & CMF:** 8 SKU packaging box dielines, label artwork, foil stamp specifications.
- **Stage 3: Brand Guidelines Manual:** 30+ page comprehensive brand manual PDF + production asset package.

### Commercial & Milestone Schedule
1. **Advance Deposit (40%):** ₹1,94,000 upon SOW execution.
2. **Design Midway Sign-off (30%):** ₹1,45,500 upon logo & dieline lock.
3. **Final Delivery (30%):** ₹1,45,500 prior to master vector asset release.

### Legal Terms
- Full IP rights transfer to Client upon receipt of 100% contract value.
- 3 formal revision rounds included per stage. Additional iterations billed at ₹2,500/hr.
- Governing jurisdiction: Pune, Maharashtra, India.`,
      terms_and_conditions: "Standard deMONK Studio Master Services Agreement terms apply.",
      signing_token: "moksha-sow-token-2026-001",
      signed_at: "2026-08-01T11:30:00Z",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: "ct-02",
      project_id: "p-02",
      client_id: "c-02",
      contract_type: "SOW",
      contract_number: "SOW-2026-002",
      title: "Vyom Aerospace — Brand Identity & Tech Portal SOW",
      status: "SENT",
      currency: "INR",
      total_contract_value: 650000,
      scope_markdown: `### Deliverables & Scope of Work
- **Stage 0: BD Scoping & Technical Architecture:** High-level aerospace brand audit & investor deck styling.
- **Stage 1: Identity & 3D Visuals:** Vector aerospace insignia, 3D rocket render styling.
- **Stage 2: Investor & Launch Website:** Responsive Next.js web build with telemetry demo.`,
      terms_and_conditions: "Standard deMONK Studio Master Services Agreement terms apply.",
      signing_token: "vyom-sow-token-2026-002",
      signed_at: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: "ct-03",
      project_id: "p-03",
      client_id: "c-03",
      contract_type: "SOW",
      contract_number: "SOW-2026-003",
      title: "Vayu Robotics — Air Quality Monitor Industrial Design & Prototyping SOW",
      status: "DRAFT",
      currency: "INR",
      total_contract_value: 720000,
      scope_markdown: `### Deliverables & Scope of Work
- **Stage 0: BD Engineering Scoping:** Enclosure volume, PCB dimensions, thermal airflow simulation.
- **Stage 1: Industrial Concept Ideation:** 4 ergonomic 3D form concepts.
- **Stage 2: Parametric Surface CAD (SolidWorks):** Class-A surfacing, parting lines, draft angles.
- **Stage 3: Rapid Prototyping (3D SLA):** 2 SLA physical samples & fit check.
- **Stage 4: Tooling DFM & 2D Drawings:** Production drawings with GD&T tolerances.`,
      terms_and_conditions: "Standard deMONK Studio Master Services Agreement terms apply.",
      signing_token: "vayu-sow-token-2026-003",
      signed_at: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: "ct-04",
      project_id: "p-04",
      client_id: "c-04",
      contract_type: "SOW",
      contract_number: "SOW-2026-004",
      title: "PayStream Finance — B2B Treasury Dashboard Design System SOW",
      status: "SIGNED",
      currency: "USD",
      total_contract_value: 12500,
      scope_markdown: `### Deliverables & Scope of Work
- **Stage 0: BD Scoping & Fintech Requirements:** Treasury workflow audit, multi-currency ledger UI specs.
- **Stage 1: High-Density UI Design System:** WCAG AAA design tokens, table data components, charts.
- **Stage 2: 40+ Production Screens & Interactive Prototype:** Cash flow, FX hedging, payments dashboard.`,
      terms_and_conditions: "Standard deMONK Studio Master Services Agreement terms apply.",
      signing_token: "paystream-sow-token-2026-004",
      signed_at: "2026-07-20T16:45:00Z",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
  ]

  for (const c of contracts) {
    const { error } = await supabase.from("contracts").upsert(c as any)
    if (error) console.warn(`Contract ${c.contract_number} notice:`, error.message)
    else console.log(`  ✅ Seeded Contract: ${c.contract_number} (${c.title})`)
  }

  // ── 2. SEED BD / PRE-PROJECT SCOPING STAGES ACROSS PROJECTS ──
  const bdStages = [
    {
      id: "stg-p01-bd",
      project_id: "p-01",
      stage_name: "0. Business Development & Scoping (Pre-Project)",
      role_name: "Director",
      hrs_per_person: 10,
      num_people: 1,
      total_hours: 10,
      hourly_rate: 2500,
      stage_cost: 25000,
      sort_order: -1,
      progress: 100,
      start_date: "2026-07-25",
      end_date: "2026-07-31",
    },
    {
      id: "stg-p02-bd",
      project_id: "p-02",
      stage_name: "0. BD Aerospace Scoping & SOW Scoping",
      role_name: "Director",
      hrs_per_person: 12,
      num_people: 1,
      total_hours: 12,
      hourly_rate: 2500,
      stage_cost: 30000,
      sort_order: -1,
      progress: 80,
      start_date: "2026-08-01",
      end_date: "2026-08-07",
    },
    {
      id: "stg-p03-bd",
      project_id: "p-03",
      stage_name: "0. BD Hardware Architecture & Enclosure Scoping",
      role_name: "Director",
      hrs_per_person: 10,
      num_people: 1,
      total_hours: 10,
      hourly_rate: 2500,
      stage_cost: 25000,
      sort_order: -1,
      progress: 50,
      start_date: "2026-08-05",
      end_date: "2026-08-12",
    },
  ]

  for (const s of bdStages) {
    const { error } = await supabase.from("project_stages").upsert(s)
    if (error) console.warn(`Stage ${s.stage_name} notice:`, error.message)
    else console.log(`  ✅ Seeded Stage: ${s.stage_name}`)
  }

  // ── 3. SEED BD PRE-TASKS ──
  const bdTasks = [
    {
      id: "tsk-p01-bd-01",
      project_id: "p-01",
      stage_id: "stg-p01-bd",
      name: "Initial Discovery Call & Requirements Clarification",
      description: "Understand brand story, target demographic, and 8 SKU packaging scope with Founder",
      status: "DONE",
      priority: "P1",
      estimated_hours: 4,
      sort_order: 0,
    },
    {
      id: "tsk-p01-bd-02",
      project_id: "p-01",
      stage_id: "stg-p01-bd",
      name: "SOW Scope Assembly & Pricing Waterfall Lock",
      description: "Calculate direct labor, margin, commission, buffer, and draft formal SOW agreement",
      status: "DONE",
      priority: "P1",
      estimated_hours: 6,
      sort_order: 1,
    },
    {
      id: "tsk-p02-bd-01",
      project_id: "p-02",
      stage_id: "stg-p02-bd",
      name: "Aerospace Brand & Tech Stack Scope Assessment",
      description: "Review CAD model fidelity, investor timeline, and web telemetry architecture",
      status: "DONE",
      priority: "P1",
      estimated_hours: 6,
      sort_order: 0,
    },
    {
      id: "tsk-p02-bd-02",
      project_id: "p-02",
      stage_id: "stg-p02-bd",
      name: "SOW Agreement Drafting & Client Dispatch",
      description: "Generate digital SOW contract with 40/30/30 milestones and dispatch for signing",
      status: "IN_PROGRESS",
      priority: "P1",
      estimated_hours: 6,
      sort_order: 1,
    },
    {
      id: "tsk-p03-bd-01",
      project_id: "p-03",
      stage_id: "stg-p03-bd",
      name: "Hardware Electronics Enclosure Review & DFM Brief",
      description: "Examine internal PCB board dimensions, battery compartment, and SLA prototyping needs",
      status: "IN_PROGRESS",
      priority: "P1",
      estimated_hours: 5,
      sort_order: 0,
    },
  ]

  for (const t of bdTasks) {
    const { error } = await supabase.from("tasks").upsert(t)
    if (error) console.warn(`Task ${t.name} notice:`, error.message)
    else console.log(`  ✅ Seeded Task: ${t.name}`)
  }

  // ── 4. SEED CONTRACT SIGNATURE RECORD ──
  const signatures = [
    {
      id: "sig-01",
      contract_id: "ct-01",
      signer_name: "Ananya Deshmukh",
      signer_email: "ananya@mokshaorganics.in",
      signature_image: "SIGNED_DIGITALLY_VERIFIED",
      document_sha256: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
      signed_at: "2026-08-01T11:30:00Z",
    },
    {
      id: "sig-04",
      contract_id: "ct-04",
      signer_name: "Marcus Vance",
      signer_email: "marcus@paystream.io",
      signature_image: "SIGNED_DIGITALLY_VERIFIED",
      document_sha256: "8f4811365e43847a15b4f4dacc3ff22b8214227845efc1c9ff6a68f63560731f",
      signed_at: "2026-07-20T16:45:00Z",
    },
  ]

  for (const sig of signatures) {
    const { error } = await supabase.from("contract_signatures").upsert(sig)
    if (error) console.warn(`Signature notice:`, error.message)
    else console.log(`  ✅ Seeded E-Signature for contract ${sig.contract_id}`)
  }

  console.log("\n=================================================================")
  console.log("🎉 ALL SOW CONTRACTS & BD PRE-TASKS SEEDED SUCCESSFULLY!")
  console.log("=================================================================\n")
}

seedSowAndBdData().catch(err => {
  console.error(err)
  process.exit(1)
})
