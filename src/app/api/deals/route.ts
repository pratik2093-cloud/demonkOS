import { NextRequest, NextResponse } from "next/server"
import crypto from "crypto"
import { createClient } from "@/lib/supabase/server"
import { getMemoryDeals, saveMemoryDeal, DealRecord } from "@/lib/deals_store"

export async function GET(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  try {
    // 1. Fetch contracts from Supabase as persistent BD deals
    const { data: dbContracts, error } = await supabase
      .from("contracts")
      .select("*, clients(id, name, contact_person, email, phone)")
      .order("created_at", { ascending: false })

    if (!error && dbContracts && dbContracts.length > 0) {
      const mappedDeals: DealRecord[] = dbContracts.map((c: any) => {
        let stage: any = "INTAKE"
        if (c.status === "SIGNED" || c.status === "ACTIVE") stage = "WON_SPAWNED"
        else if (c.status === "SENT") stage = "SENT_FOR_SIGNATURE"
        else if (c.terms_and_conditions && c.terms_and_conditions.length > 50) stage = "AGREEMENT_DRAFT"
        else if (c.scope_markdown && c.scope_markdown.length > 50) stage = "SCOPING"

        return {
          id: c.id,
          title: c.title || "Creative Project Deal",
          client_id: c.client_id || c.clients?.id || null,
          client_name: c.clients?.name || undefined,
          contact_person: c.clients?.contact_person || undefined,
          email: c.clients?.email || undefined,
          phone: c.clients?.phone || undefined,
          deal_stage: stage,
          service_type: "WEBSITE_DESIGN",
          target_value: Number(c.total_contract_value) || 350000,
          currency: c.currency || "INR",
          icp_score: 90,
          lead_status: "HOT",
          template_id: "tpl-web-master",
          contract_id: c.id,
          contract_number: c.contract_number,
          signing_token: c.signing_token || `token-${c.id}`,
          sow_markdown: c.scope_markdown,
          sop_markdown: c.terms_and_conditions,
          vault_documents: [],
          project_id: c.project_id || null,
          created_at: c.created_at,
          updated_at: c.updated_at || c.created_at,
        }
      })

      // Sync memory store
      mappedDeals.forEach(d => saveMemoryDeal(d))

      return NextResponse.json(mappedDeals)
    }
  } catch (err) {
    console.warn("Supabase contracts deal fetch notice:", err)
  }

  // Fallback to memory deals
  return NextResponse.json(getMemoryDeals())
}

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await req.json()
  const {
    title,
    clientId,
    clientName,
    contactPerson,
    email,
    phone,
    serviceType,
    targetValue,
    currency,
    icpScore,
    leadStatus,
    templateId,
    sopMarkdown,
    sowMarkdown,
  } = body

  if (!title?.trim()) {
    return NextResponse.json({ error: "Title is required" }, { status: 400 })
  }

  const dealId = crypto.randomUUID()
  const contractNumber = `CNT-2026-${String(crypto.randomInt(1000, 10000))}`
  const signingToken = crypto.randomBytes(24).toString("base64url")

  const newDeal: DealRecord = {
    id: dealId,
    title: title.trim(),
    client_id: clientId || null,
    client_name: clientName || "",
    contact_person: contactPerson || "",
    email: email || "",
    phone: phone || "",
    deal_stage: "INTAKE",
    service_type: serviceType || "WEBSITE_DESIGN",
    target_value: Number(targetValue) || 350000,
    currency: currency || "INR",
    icp_score: Number(icpScore) || 85,
    lead_status: leadStatus || "HOT",
    template_id: templateId || "tpl-web-master",
    contract_number: contractNumber,
    signing_token: signingToken,
    sow_markdown: sowMarkdown || "## Scope of Work\n- Discovery & IA\n- UI/UX Screens & Prototype\n- Handoff & Assets",
    sop_markdown: sopMarkdown || "## Studio Operating Procedure\n- Weekly progress review on Thursdays\n- 3 revision rounds included in scope",
    vault_documents: [],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }

  // 1. Create Pre-Project in Supabase 'projects' table (status: LEAD)
  try {
    const { data: proj } = await supabase
      .from("projects")
      .insert({
        id: newDeal.id,
        client_id: newDeal.client_id || null,
        name: newDeal.title,
        service_type: newDeal.service_type,
        status: "LEAD",
        health: "GREEN",
        quoted_price: newDeal.target_value,
        floor_price: Math.round(newDeal.target_value * 0.85),
        direct_labour_cost: Math.round(newDeal.target_value * 0.65),
        profit_margin_amount: Math.round(newDeal.target_value * 0.25),
        deadline: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString(),
        created_at: newDeal.created_at,
        updated_at: newDeal.updated_at,
      })
      .select()
      .maybeSingle()

    // 2. Create Contract in Supabase 'contracts' table
    const { data: contract } = await supabase
      .from("contracts")
      .insert({
        id: crypto.randomUUID(),
        project_id: newDeal.id,
        client_id: newDeal.client_id || null,
        title: newDeal.title,
        contract_type: "FIXED_SCOPE",
        contract_number: contractNumber,
        status: "DRAFT",
        currency: newDeal.currency,
        total_contract_value: newDeal.target_value,
        scope_markdown: newDeal.sow_markdown,
        terms_and_conditions: newDeal.sop_markdown,
        signing_token: newDeal.signing_token,
        created_at: newDeal.created_at,
        updated_at: newDeal.updated_at,
      })
      .select()
      .maybeSingle()

    if (proj) {
      newDeal.project_id = proj.id
    }
  } catch (err) {
    console.warn("Supabase project/contract insert notice:", err)
  }

  const saved = saveMemoryDeal(newDeal)
  return NextResponse.json(saved, { status: 201 })
}
