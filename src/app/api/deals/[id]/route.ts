import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { getMemoryDeal, saveMemoryDeal, deleteMemoryDeal, DealRecord } from "@/lib/deals_store"

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  try {
    const { data: contract, error } = await supabase
      .from("contracts")
      .select("*, clients(id, name, contact_person, email, phone)")
      .eq("id", id)
      .maybeSingle()

    if (!error && contract) {
      let stage: any = "INTAKE"
      if (contract.status === "SIGNED" || contract.status === "ACTIVE") stage = "WON_SPAWNED"
      else if (contract.status === "SENT") stage = "SENT_FOR_SIGNATURE"
      else if (contract.terms_and_conditions && contract.terms_and_conditions.length > 50) stage = "AGREEMENT_DRAFT"
      else if (contract.scope_markdown && contract.scope_markdown.length > 50) stage = "SCOPING"

      const deal: DealRecord = {
        id: contract.id,
        title: contract.title || "Creative Deal",
        client_id: contract.client_id || contract.clients?.id || null,
        client_name: contract.clients?.name || undefined,
        contact_person: contract.clients?.contact_person || undefined,
        email: contract.clients?.email || undefined,
        phone: contract.clients?.phone || undefined,
        deal_stage: stage,
        service_type: "WEBSITE_DESIGN",
        target_value: Number(contract.total_contract_value) || 350000,
        currency: contract.currency || "INR",
        icp_score: 90,
        lead_status: "HOT",
        template_id: "tpl-web-master",
        contract_id: contract.id,
        contract_number: contract.contract_number,
        signing_token: contract.signing_token || `token-${contract.id}`,
        sow_markdown: contract.scope_markdown,
        sop_markdown: contract.terms_and_conditions,
        vault_documents: [],
        project_id: contract.project_id || null,
        created_at: contract.created_at,
        updated_at: contract.updated_at || contract.created_at,
      }
      saveMemoryDeal(deal)
      return NextResponse.json(deal)
    }
  } catch (err) {
    console.warn("Supabase single contract deal fetch notice:", err)
  }

  const memoryDeal = getMemoryDeal(id)
  if (!memoryDeal) return NextResponse.json({ error: "Deal not found" }, { status: 404 })
  return NextResponse.json(memoryDeal)
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const updates = await req.json()
  const existing = getMemoryDeal(id)

  const merged: DealRecord = {
    ...(existing || {
      id,
      title: updates.title || "Creative Deal",
      client_id: updates.client_id || null,
      deal_stage: "INTAKE",
      service_type: "WEBSITE_DESIGN",
      target_value: 350000,
      currency: "INR",
      icp_score: 90,
      lead_status: "HOT",
      vault_documents: [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }),
    ...updates,
    updated_at: new Date().toISOString(),
  }

  // Update Supabase 'contracts' table
  try {
    let contractStatus = "DRAFT"
    if (merged.deal_stage === "WON_SPAWNED") contractStatus = "SIGNED"
    else if (merged.deal_stage === "SENT_FOR_SIGNATURE") contractStatus = "SENT"

    await supabase
      .from("contracts")
      .upsert({
        id: merged.id,
        client_id: merged.client_id || null,
        title: merged.title,
        status: contractStatus,
        currency: merged.currency || "INR",
        total_contract_value: Number(merged.target_value) || 0,
        scope_markdown: merged.sow_markdown || (merged.scope_stages ? JSON.stringify(merged.scope_stages) : undefined),
        terms_and_conditions: merged.sop_markdown,
        signing_token: merged.signing_token || `token-${merged.id}`,
        project_id: merged.project_id || null,
        updated_at: new Date().toISOString(),
      })
  } catch (err) {
    console.warn("Supabase contract upsert notice:", err)
  }

  const saved = saveMemoryDeal(merged)
  return NextResponse.json(saved)
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  try {
    await supabase.from("contracts").delete().eq("id", id)
  } catch (err) {
    console.warn("Supabase contract delete notice:", err)
  }

  deleteMemoryDeal(id)
  return NextResponse.json({ success: true })
}
