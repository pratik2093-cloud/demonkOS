import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { calculateFullProject } from "@/lib/pricing"
import { isUuid } from "@/lib/auth"

type Params = Promise<{ id: string }>

export async function GET(_req: NextRequest, { params }: { params: Params }) {
  const { id } = await params
  if (!isUuid(id)) return NextResponse.json({ error: "Invalid project ID" }, { status: 400 })
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { data, error } = await supabase
    .from("projects")
    .select("*, clients(*), project_stages(*)")
    .eq("id", id)
    .single()

  if (error || !data) return NextResponse.json({ error: "Not found" }, { status: 404 })
  return NextResponse.json(data)
}

export async function PATCH(req: NextRequest, { params }: { params: Params }) {
  const { id } = await params
  if (!isUuid(id)) return NextResponse.json({ error: "Invalid project ID" }, { status: 400 })
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { data: userData } = await supabase.from("users").select("role").eq("supabase_id", user.id).maybeSingle()
  const role = userData?.role ?? "DESIGNER"

  const body = await req.json()
  const { name, clientId, serviceType, profitMarginPct, commissionPct, negotiationBufferPct, useCustomPricing, stages, status } = body

  // ─── Fast path: status-only update (from Kanban drag-drop) ───
  if (status !== undefined && !name && !stages) {
    const { error } = await supabase.from("projects").update({ status, updated_at: new Date().toISOString() }).eq("id", id)
    if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
    return NextResponse.json({ success: true })
  }

  // Full project / pricing edits require DIRECTOR or PM
  if (!["DIRECTOR", "PM"].includes(role)) {
    return NextResponse.json({ error: "Forbidden: Only Directors and PMs can edit project scope or pricing" }, { status: 403 })
  }

  // Respect pricing_locked flag
  const { data: existingProject } = await supabase
    .from("projects")
    .select("pricing_locked")
    .eq("id", id)
    .maybeSingle()

  if (!existingProject) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 })
  }
  if (existingProject.pricing_locked && role !== "DIRECTOR") {
    return NextResponse.json({ error: "Project pricing is locked" }, { status: 409 })
  }

  const result = calculateFullProject(stages ?? [], profitMarginPct, commissionPct, negotiationBufferPct)
  const w = result.waterfall

  // Update project
  const { error: projErr } = await supabase
    .from("projects")
    .update({
      name: name?.trim(),
      client_id: clientId || null,
      service_type: serviceType,
      profit_margin_pct: profitMarginPct,
      commission_pct: commissionPct,
      negotiation_buffer_pct: negotiationBufferPct,
      use_custom_pricing: useCustomPricing,
      direct_labour_cost: w.directLabourCost,
      profit_margin_amount: w.profitMarginAmount,
      project_base_cost: w.projectBaseCost,
      commission_amount: w.commissionAmount,
      final_cost_before_neg: w.finalCostBeforeNeg,
      quoted_price: w.quotedPrice,
      floor_price: w.floorPrice,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)

  if (projErr) return NextResponse.json({ error: "Internal server error" }, { status: 500 })

  // Replace stages
  if (stages) {
    await supabase.from("project_stages").delete().eq("project_id", id)

    const stageRows = stages.map((s: any, i: number) => ({
      project_id: id,
      stage_name: s.stageName,
      role_name: s.roleName,
      hrs_per_person: s.hrsPerPerson,
      num_people: s.numPeople,
      total_hours: s.hrsPerPerson * s.numPeople,
      hourly_rate: s.hourlyRate,
      stage_cost: s.hrsPerPerson * s.numPeople * s.hourlyRate,
      sort_order: i,
      template_eligible: s.templateEligible ?? false,
      hours_reduction_pct: s.hoursReductionPct ?? 0,
    }))

    if (stageRows.length) {
      const { error: stageErr } = await supabase.from("project_stages").insert(stageRows)
      if (stageErr) console.error("Stage update error:", stageErr)
    }
  }

  return NextResponse.json({ success: true })
}

export async function DELETE(_req: NextRequest, { params }: { params: Params }) {
  const { id } = await params
  if (!isUuid(id)) return NextResponse.json({ error: "Invalid project ID" }, { status: 400 })
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { data: userData } = await supabase.from("users").select("role").eq("supabase_id", user.id).single()
  if (!["DIRECTOR", "PM"].includes(userData?.role ?? "")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { error } = await supabase.from("projects").delete().eq("id", id)
  if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  return NextResponse.json({ success: true })
}
