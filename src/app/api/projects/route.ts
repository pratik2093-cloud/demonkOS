import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { calculateFullProject } from "@/lib/pricing"

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  // ── Role guard: only DIRECTOR and PM can create projects ────────
  const { data: userData } = await supabase.from("users").select("role").eq("supabase_id", user.id).single()
  if (!["DIRECTOR", "PM"].includes(userData?.role ?? "")) {
    return NextResponse.json({ error: "Forbidden: only Directors and PMs can create projects" }, { status: 403 })
  }

  const body = await req.json()
  let { name, clientId, serviceType, profitMarginPct, commissionPct, negotiationBufferPct, useCustomPricing, stages } = body
  const { spawnedFromTemplateId } = body

  if (!name?.trim()) return NextResponse.json({ error: "Project name required" }, { status: 400 })

  // ── Template spawn: copy stages from master template ────────────
  if (spawnedFromTemplateId) {
    const [{ data: tmpl }, { data: tmplStages }] = await Promise.all([
      supabase.from("projects").select("*").eq("id", spawnedFromTemplateId).single(),
      supabase.from("project_stages").select("*").eq("project_id", spawnedFromTemplateId).order("sort_order"),
    ])
    if (tmpl && tmplStages?.length) {
      // Inherit all financial params from master template
      profitMarginPct       = profitMarginPct        ?? tmpl.profit_margin_pct
      commissionPct         = commissionPct           ?? tmpl.commission_pct
      negotiationBufferPct  = negotiationBufferPct    ?? tmpl.negotiation_buffer_pct
      useCustomPricing      = useCustomPricing        ?? tmpl.use_custom_pricing
      // Map DB stage rows → pricing stage shape
      stages = tmplStages.map((s: any) => ({
        stageName:         s.stage_name,
        roleName:          s.role_name,
        hrsPerPerson:      s.hrs_per_person,
        numPeople:         s.num_people,
        hourlyRate:        s.hourly_rate,
        templateEligible:  s.template_eligible,
        hoursReductionPct: s.hours_reduction_pct,
      }))
    }
  }

  const result = calculateFullProject(stages, profitMarginPct, commissionPct, negotiationBufferPct)
  const w = result.waterfall

  const { data: project, error: projErr } = await supabase
    .from("projects")
    .insert({
      id:                        crypto.randomUUID(),
      name:                      name.trim(),
      client_id:                 clientId || null,
      service_type:              serviceType,
      profit_margin_pct:         profitMarginPct,
      commission_pct:            commissionPct,
      negotiation_buffer_pct:    negotiationBufferPct,
      use_custom_pricing:        useCustomPricing,
      direct_labour_cost:        w.directLabourCost,
      profit_margin_amount:      w.profitMarginAmount,
      project_base_cost:         w.projectBaseCost,
      commission_amount:         w.commissionAmount,
      final_cost_before_neg:     w.finalCostBeforeNeg,
      quoted_price:              body.quotedPrice ?? w.quotedPrice,  // allow override from template spawn
      floor_price:               w.floorPrice,
      spawned_from_template_id:  spawnedFromTemplateId ?? null,
      created_at:                new Date().toISOString(),
      updated_at:                new Date().toISOString(),
    })
    .select("id")
    .single()

  if (projErr) {
    console.error("Create project error:", projErr)
    return NextResponse.json({ error: projErr.message }, { status: 500 })
  }

  // Insert stages
  if (stages?.length) {
    const stageRows = stages.map((s: any, i: number) => ({
      id:                  crypto.randomUUID(),
      project_id:          project.id,
      stage_name:          s.stageName,
      role_name:           s.roleName,
      hrs_per_person:      s.hrsPerPerson,
      num_people:          s.numPeople,
      total_hours:         s.hrsPerPerson * s.numPeople,
      hourly_rate:         s.hourlyRate,
      stage_cost:          s.hrsPerPerson * s.numPeople * s.hourlyRate,
      sort_order:          i,
      template_eligible:   s.templateEligible ?? false,
      hours_reduction_pct: s.hoursReductionPct ?? 0,
    }))
    const { error: stageErr } = await supabase.from("project_stages").insert(stageRows)
    if (stageErr) console.error("Stage insert error:", stageErr)
  }

  // Record audit log for project creation
  try {
    await supabase.from("audit_logs").insert({
      id: crypto.randomUUID(),
      user_id: user.id,
      user_email: user.email,
      action: "PROJECT_CREATED",
      resource_type: "PROJECT",
      resource_id: project.id,
      status: "SUCCESS",
      details_json: { name: name.trim(), serviceType, quotedPrice: body.quotedPrice ?? w.quotedPrice },
      created_at: new Date().toISOString(),
    })
  } catch (_) {}

  return NextResponse.json({ id: project.id }, { status: 201 })
}

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { data, error } = await supabase
    .from("projects")
    .select("*, clients(name)")
    .order("updated_at", { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}
