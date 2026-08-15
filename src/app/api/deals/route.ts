import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { getMemoryDeals, saveMemoryDeal, DealRecord } from "@/lib/deals_store"

export async function GET(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  try {
    const { data: dealsData, error } = await supabase
      .from("deals")
      .select("*, clients(name, contact_person, email, phone)")
      .order("created_at", { ascending: false })

    if (!error && dealsData && dealsData.length > 0) {
      const mapped = dealsData.map((d: any) => ({
        ...d,
        client_name: d.clients?.name || d.client_name,
        contact_person: d.clients?.contact_person || d.contact_person,
        email: d.clients?.email || d.email,
        phone: d.clients?.phone || d.phone,
      }))
      return NextResponse.json(mapped)
    }
  } catch (err) {
    console.warn("Supabase deals fetch fallback to memory store:", err)
  }

  // Fallback to memory store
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
  } = body

  if (!title?.trim() || !serviceType) {
    return NextResponse.json({ error: "Title and serviceType required" }, { status: 400 })
  }

  const dealId = crypto.randomUUID()
  const newDeal: DealRecord = {
    id: dealId,
    title: title.trim(),
    client_id: clientId || null,
    client_name: clientName || "",
    contact_person: contactPerson || "",
    email: email || "",
    phone: phone || "",
    deal_stage: "INTAKE",
    service_type: serviceType,
    target_value: Number(targetValue) || 0,
    currency: currency || "INR",
    icp_score: Number(icpScore) || 85,
    lead_status: leadStatus || "WARM",
    template_id: templateId || "tpl-web-master",
    sop_markdown: sopMarkdown || "## Studio Operating Procedure\n- Weekly progress review\n- 3 revision rounds included",
    vault_documents: [],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }

  // Try saving to Supabase
  try {
    const { data: inserted, error } = await supabase
      .from("deals")
      .insert({
        id: newDeal.id,
        title: newDeal.title,
        client_id: newDeal.client_id,
        deal_stage: newDeal.deal_stage,
        service_type: newDeal.service_type,
        target_value: newDeal.target_value,
        currency: newDeal.currency,
        icp_score: newDeal.icp_score,
        lead_status: newDeal.lead_status,
        template_id: newDeal.template_id,
        sop_markdown: newDeal.sop_markdown,
        vault_documents: newDeal.vault_documents,
        created_at: newDeal.created_at,
        updated_at: newDeal.updated_at,
      })
      .select()
      .single()

    if (!error && inserted) {
      saveMemoryDeal(newDeal)
      return NextResponse.json(inserted, { status: 201 })
    }
  } catch (err) {
    console.warn("Supabase deal insert fallback to memory:", err)
  }

  const saved = saveMemoryDeal(newDeal)
  return NextResponse.json(saved, { status: 201 })
}
