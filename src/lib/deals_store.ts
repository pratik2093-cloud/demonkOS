export type DealStage = "INTAKE" | "BRIEFING" | "SCOPING" | "AGREEMENT_DRAFT" | "SENT_FOR_SIGNATURE" | "WON_SPAWNED" | "LOST"
export type LeadStatus = "HOT" | "WARM" | "COLD"
export type ServiceLine = "WEBSITE_DESIGN" | "WEB_APP" | "UI_UX_DESIGN" | "BRAND_IDENTITY" | "COLLATERALS" | "INDUSTRIAL_DESIGN"

export interface VaultDoc {
  id?: string
  title: string
  type: "NDA" | "PITCH_DECK" | "CAD_SPEC" | "PURCHASE_ORDER" | "SOP" | "REFERENCE"
  url: string
  created_at: string
}

export interface DealRecord {
  id: string
  title: string
  client_id: string | null
  client_name?: string
  contact_person?: string
  email?: string
  phone?: string
  deal_stage: DealStage
  service_type: ServiceLine
  target_value: number
  currency: string
  icp_score: number
  lead_status: LeadStatus
  template_id?: string
  brief_id?: string
  contract_id?: string
  contract_number?: string
  signing_token?: string
  brief_data?: any
  scope_stages?: any[]
  sow_markdown?: string
  sop_markdown?: string
  vault_documents: VaultDoc[]
  project_id?: string | null
  created_at: string
  updated_at: string
}

// In-memory fallback deals store (persistent across requests in Node runtime)
let MEMORY_DEALS: DealRecord[] = [
  {
    id: "deal-01",
    title: "Moksha Organics — Premium Gen-Z Brand & Packaging Suite",
    client_id: "c-01",
    client_name: "Moksha Organics",
    contact_person: "Ananya Deshmukh",
    email: "ananya@mokshaorganics.com",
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
    created_at: "2026-08-01T10:00:00.000Z",
    updated_at: "2026-08-14T18:00:00.000Z",
  },
  {
    id: "deal-02",
    title: "Vyom Aerospace — B2B Defense Telemetry Portal",
    client_id: "c-02",
    client_name: "Vyom Aerospace",
    contact_person: "Col. Raghavan (Retd.)",
    email: "raghavan@vyomaerospace.in",
    deal_stage: "AGREEMENT_DRAFT",
    service_type: "WEBSITE_DESIGN",
    target_value: 485000,
    currency: "INR",
    icp_score: 95,
    lead_status: "HOT",
    template_id: "tpl-web-master",
    contract_number: "SOW-202608-0001",
    signing_token: "vyom-token-2026",
    sop_markdown: "## High-Security Telemetry Portal SOP\n- Weekly sprint reviews with technical team\n- ISO 27001 compliant code handoff via private GitHub repo\n- Milestone payment split: 40% Advance, 30% Alpha, 30% Final Delivery",
    vault_documents: [
      { title: "Defense NDA & Clearance Form", type: "NDA", url: "https://drive.google.com/file/d/vyom-nda-signed", created_at: new Date().toISOString() },
      { title: "Telemetry Architecture Spec", type: "CAD_SPEC", url: "https://drive.google.com/file/d/telemetry-spec", created_at: new Date().toISOString() }
    ],
    created_at: "2026-08-02T11:00:00.000Z",
    updated_at: "2026-08-14T19:00:00.000Z",
  },
  {
    id: "deal-03",
    title: "Vayu Robotics — AirSense Pro IoT Enclosure & Tooling DFM",
    client_id: "c-03",
    client_name: "Vayu Robotics",
    contact_person: "Tanmay Shah",
    email: "tanmay@vayurobotics.com",
    deal_stage: "WON_SPAWNED",
    service_type: "INDUSTRIAL_DESIGN",
    target_value: 420000,
    currency: "INR",
    icp_score: 90,
    lead_status: "HOT",
    template_id: "tpl-hardware-master",
    project_id: "p-01",
    sop_markdown: "## Industrial Prototyping SOP\n- 50-micron SLA rapid prototyping with ProtoLabs Pune\n- PCB fitment tolerance testing (±0.15mm)\n- Tooling DFM injection molding sign-off with vendor",
    vault_documents: [
      { title: "AirSense Hardware Spec v2.1", type: "CAD_SPEC", url: "https://drive.google.com/file/d/airsense-cad", created_at: new Date().toISOString() },
      { title: "ProtoLabs Vendor PO", type: "PURCHASE_ORDER", url: "https://drive.google.com/file/d/protolabs-po", created_at: new Date().toISOString() }
    ],
    created_at: "2026-08-03T12:00:00.000Z",
    updated_at: "2026-08-14T20:00:00.000Z",
  },
  {
    id: "deal-04",
    title: "PayStream Finance — B2B Neo-Banking Web App",
    client_id: "c-04",
    client_name: "PayStream Finance",
    contact_person: "Rohit Agarwal",
    email: "rohit@paystream.io",
    deal_stage: "INTAKE",
    service_type: "WEB_APP",
    target_value: 550000,
    currency: "INR",
    icp_score: 85,
    lead_status: "WARM",
    template_id: "tpl-web-master",
    sop_markdown: "## Fintech Platform SOP\n- WCAG AAA accessibility compliance\n- End-to-end design token synchronization with Next.js repo",
    vault_documents: [],
    created_at: "2026-08-04T13:00:00.000Z",
    updated_at: "2026-08-14T21:00:00.000Z",
  }
]

export function getMemoryDeals(): DealRecord[] {
  return [...MEMORY_DEALS]
}

export function getMemoryDeal(id: string): DealRecord | undefined {
  return MEMORY_DEALS.find(d => d.id === id)
}

export function saveMemoryDeal(deal: DealRecord): DealRecord {
  const idx = MEMORY_DEALS.findIndex(d => d.id === deal.id)
  if (idx >= 0) {
    MEMORY_DEALS[idx] = { ...deal, updated_at: new Date().toISOString() }
    return MEMORY_DEALS[idx]
  } else {
    const newDeal = { ...deal, created_at: new Date().toISOString(), updated_at: new Date().toISOString() }
    MEMORY_DEALS.unshift(newDeal)
    return newDeal
  }
}

export function updateMemoryDeal(id: string, updates: Partial<DealRecord>): DealRecord | undefined {
  const idx = MEMORY_DEALS.findIndex(d => d.id === id)
  if (idx >= 0) {
    MEMORY_DEALS[idx] = { ...MEMORY_DEALS[idx], ...updates, updated_at: new Date().toISOString() }
    return MEMORY_DEALS[idx]
  }
  return undefined
}

export function deleteMemoryDeal(id: string): boolean {
  const initial = MEMORY_DEALS.length
  MEMORY_DEALS = MEMORY_DEALS.filter(d => d.id !== id)
  return MEMORY_DEALS.length < initial
}
