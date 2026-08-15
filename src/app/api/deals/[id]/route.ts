import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { getMemoryDeal, saveMemoryDeal, deleteMemoryDeal } from "@/lib/deals_store"

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  try {
    const { data: deal, error } = await supabase
      .from("deals")
      .select("*, clients(name, contact_person, email, phone)")
      .eq("id", id)
      .single()

    if (!error && deal) {
      return NextResponse.json({
        ...deal,
        client_name: deal.clients?.name || deal.client_name,
        contact_person: deal.clients?.contact_person || deal.contact_person,
        email: deal.clients?.email || deal.email,
        phone: deal.clients?.phone || deal.phone,
      })
    }
  } catch (err) {
    console.warn("Supabase single deal fetch fallback:", err)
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

  const merged = {
    ...(existing || { id }),
    ...updates,
    updated_at: new Date().toISOString(),
  }

  try {
    await supabase
      .from("deals")
      .update({
        deal_stage: updates.deal_stage || updates.dealStage,
        target_value: updates.target_value || updates.targetValue,
        template_id: updates.template_id || updates.templateId,
        brief_id: updates.brief_id || updates.briefId,
        contract_id: updates.contract_id || updates.contractId,
        sop_markdown: updates.sop_markdown || updates.sopMarkdown,
        vault_documents: updates.vault_documents || updates.vaultDocuments,
        project_id: updates.project_id || updates.projectId,
        lead_status: updates.lead_status || updates.leadStatus,
        icp_score: updates.icp_score || updates.icpScore,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
  } catch (err) {
    console.warn("Supabase deal update fallback to memory:", err)
  }

  const saved = saveMemoryDeal(merged as any)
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
    await supabase.from("deals").delete().eq("id", id)
  } catch (err) {
    console.warn("Supabase deal delete fallback:", err)
  }

  deleteMemoryDeal(id)
  return NextResponse.json({ success: true })
}
