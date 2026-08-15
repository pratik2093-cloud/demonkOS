import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://bgluguxovpldkczgijet.supabase.co"
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJnbHVndXhvdnBsZGtjemdpamV0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDEzMzQzNzcsImV4cCI6MjA1NjkxMDM3N30.i9p15Q8-4V1R2p0y4C7r0jV3F3-8P7Q3L1N9K6w0-g4"

const supabase = createClient(supabaseUrl, supabaseKey)

export async function runBdMigration() {
  console.log("Checking and seeding deals and project_documents tables...")

  // Check if deals table exists by attempting a select
  const { data: testDeals, error: dealsErr } = await supabase.from("deals").select("id").limit(1)

  if (dealsErr) {
    console.log("Deals table query note:", dealsErr.message)
  }

  // Fetch clients to link deals
  const { data: clients } = await supabase.from("clients").select("id, name")
  const clientMap = (clients || []).reduce((acc: any, c: any) => {
    acc[c.name] = c.id
    return acc
  }, {})

  const sampleDeals = [
    {
      id: "deal-01",
      title: "Moksha Organics — Premium Gen-Z Brand & Packaging Suite",
      client_id: clientMap["Moksha Organics"] || (clients?.[0]?.id ?? null),
      deal_stage: "SCOPING",
      service_type: "BRAND_IDENTITY",
      target_value: 385000,
      currency: "INR",
      icp_score: 92,
      lead_status: "HOT",
      template_id: "tpl-brand-master",
      sop_markdown: "## Studio Delivery SOP\n- **Weekly Demos:** Thursdays at 4:00 PM IST\n- **Feedback Turnaround:** 48 hours via Figma comment pins\n- **Revision Governance:** 3 rounds included in base agreement",
      vault_documents: [
        { title: "Moksha Mutual NDA", type: "NDA", url: "https://drive.google.com/file/d/moksha-nda", created_at: new Date().toISOString() },
        { title: "Brand Identity Discovery Deck", type: "PITCH_DECK", url: "https://www.figma.com/file/moksha-discovery", created_at: new Date().toISOString() }
      ],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: "deal-02",
      title: "Vyom Aerospace — B2B Defense Telemetry Portal",
      client_id: clientMap["Vyom Aerospace"] || (clients?.[1]?.id ?? null),
      deal_stage: "AGREEMENT_DRAFT",
      service_type: "WEBSITE_DESIGN",
      target_value: 485000,
      currency: "INR",
      icp_score: 95,
      lead_status: "HOT",
      template_id: "tpl-web-master",
      sop_markdown: "## High-Security Telemetry Portal SOP\n- Weekly sprint reviews with Air Commodore (Retd.) K. Joshi\n- ISO 27001 compliant code handoff via private GitHub repo\n- Milestone payment split: 40% Advance, 30% Alpha, 30% Final Delivery",
      vault_documents: [
        { title: "Defense NDA & Clearance Form", type: "NDA", url: "https://drive.google.com/file/d/vyom-nda-signed", created_at: new Date().toISOString() },
        { title: "Telemetry Architecture Spec", type: "CAD_SPEC", url: "https://drive.google.com/file/d/telemetry-spec", created_at: new Date().toISOString() }
      ],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: "deal-03",
      title: "Vayu Robotics — AirSense Pro IoT Enclosure & Tooling DFM",
      client_id: clientMap["Vayu Robotics"] || (clients?.[2]?.id ?? null),
      deal_stage: "WON_SPAWNED",
      service_type: "INDUSTRIAL_DESIGN",
      target_value: 420000,
      currency: "INR",
      icp_score: 90,
      lead_status: "HOT",
      template_id: "tpl-hardware-master",
      sop_markdown: "## Industrial Prototyping SOP\n- 50-micron SLA rapid prototyping with ProtoLabs Pune\n- PCB fitment tolerance testing (±0.15mm)\n- Tooling DFM injection molding sign-off with vendor",
      vault_documents: [
        { title: "AirSense Hardware Spec v2.1", type: "CAD_SPEC", url: "https://drive.google.com/file/d/airsense-cad", created_at: new Date().toISOString() },
        { title: "ProtoLabs Vendor PO", type: "PURCHASE_ORDER", url: "https://drive.google.com/file/d/protolabs-po", created_at: new Date().toISOString() }
      ],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: "deal-04",
      title: "PayStream Finance — B2B Neo-Banking Web App",
      client_id: clientMap["PayStream"] || (clients?.[0]?.id ?? null),
      deal_stage: "INTAKE",
      service_type: "WEB_APP",
      target_value: 550000,
      currency: "INR",
      icp_score: 85,
      lead_status: "WARM",
      template_id: "tpl-web-master",
      sop_markdown: "## Fintech Platform SOP\n- WCAG AAA accessibility compliance\n- End-to-end design token synchronization with Next.js repo",
      vault_documents: [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }
  ]

  for (const deal of sampleDeals) {
    const { error: upsertErr } = await supabase.from("deals").upsert(deal, { onConflict: "id" })
    if (upsertErr) {
      console.warn("Deal upsert notice:", upsertErr.message)
    } else {
      console.log(`✅ Seeded deal: ${deal.title}`)
    }
  }

  console.log("BD Migration & Seed Complete.")
}

if (require.main === module) {
  runBdMigration().then(() => process.exit(0))
}
