import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { calculateFullProject } from "@/lib/pricing"
import { getMonkBlueprintForService } from "@/lib/templates"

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

  // ── If no custom stages provided, default to official deMONK M.O.N.K. Framework Blueprint ──
  if (!stages || stages.length === 0) {
    const monkBlueprint = getMonkBlueprintForService(serviceType)
    stages = monkBlueprint.stages.map((s) => ({
      stageName: s.stageName,
      roleName: s.roleName,
      hrsPerPerson: s.hrsPerPerson,
      numPeople: s.numPeople,
      hourlyRate: s.hourlyRate,
      tasks: s.tasks,
    }))
  }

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
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }

  // Insert stages and their specialized non-repetitive tasks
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

    // Insert discipline-specific tasks and subtasks for each M.O.N.K. stage
    for (let i = 0; i < stages.length; i++) {
      const s = stages[i]
      const stageRowId = stageRows[i]?.id
      if (s.tasks && s.tasks.length > 0 && stageRowId) {
        for (let j = 0; j < s.tasks.length; j++) {
          const t = s.tasks[j]
          const taskId = crypto.randomUUID()
          await supabase.from("tasks").insert({
            id: taskId,
            project_id: project.id,
            stage_id: stageRowId,
            name: t.name,
            description: t.description || "",
            status: "TODO",
            priority: t.priority || "P2",
            estimated_hours: t.estimatedHours || 8,
            sort_order: j,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          if (t.subtasks && t.subtasks.length > 0) {
            for (let k = 0; k < t.subtasks.length; k++) {
              await supabase.from("subtasks").insert({
                id: crypto.randomUUID(),
                task_id: taskId,
                project_id: project.id,
                name: t.subtasks[k],
                status: "TODO",
                estimated_hours: 2,
                sort_order: k,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
              })
            }
          }
        }
      }
    }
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

  if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  return NextResponse.json(data)
}
