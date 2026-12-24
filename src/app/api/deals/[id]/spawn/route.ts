import { NextRequest, NextResponse } from "next/server"
import crypto from "crypto"
import { MASTER_TEMPLATES, getMonkBlueprintForService } from "@/lib/templates"
import { calculateStage, calculateWaterfall } from "@/lib/pricing"
import { getMemoryDeal, saveMemoryDeal } from "@/lib/deals_store"
import { requireRole } from "@/lib/auth"

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(["DIRECTOR", "PM"])
  if (!auth.ok) return auth.response
  const { supabase } = auth.ctx
  const { id } = await params

  // 1. Resolve Deal info (try memory first, then Supabase contracts / projects)
  let deal = getMemoryDeal(id)

  if (!deal) {
    const { data: contract } = await supabase
      .from("contracts")
      .select("*, clients(id, name), projects(*)")
      .eq("id", id)
      .maybeSingle()

    if (contract) {
      deal = {
        id: contract.id,
        title: contract.title || "Spawned Creative Project",
        client_id: contract.client_id || null,
        client_name: contract.clients?.name,
        deal_stage: "WON_SPAWNED",
        service_type: "WEBSITE_DESIGN",
        target_value: Number(contract.total_contract_value) || 450000,
        currency: contract.currency || "INR",
        icp_score: 90,
        lead_status: "HOT",
        template_id: "tpl-digital-monk",
        sow_markdown: contract.scope_markdown,
        sop_markdown: contract.terms_and_conditions,
        vault_documents: [],
        project_id: contract.project_id || contract.id,
        created_at: contract.created_at,
        updated_at: new Date().toISOString(),
      }
    }
  }

  if (!deal) {
    return NextResponse.json({ error: "Deal not found" }, { status: 404 })
  }

  const template =
    MASTER_TEMPLATES.find(t => t.id === deal.template_id) ||
    getMonkBlueprintForService(deal.service_type)

  const projectId = deal.project_id || deal.id
  const projectName = deal.title.includes("—") ? deal.title.split("—")[0].trim() : deal.title

  // 2. Calculate pricing waterfall from master template
  const calculatedStages = template.stages.map((s, idx) => ({
    ...calculateStage({
      id: `stage-${idx}`,
      stageName: s.stageName,
      roleName: s.roleName,
      hrsPerPerson: s.hrsPerPerson,
      numPeople: s.numPeople,
      hourlyRate: s.hourlyRate,
      sortOrder: idx,
    }),
    isPreTask: s.isPreTask,
    tasks: s.tasks || [],
  }))

  const waterfall = calculateWaterfall(
    calculatedStages,
    template.defaultMarginPct || 25,
    template.defaultCommissionPct || 5,
    template.defaultBufferPct || 10
  )

  const finalQuoted = deal.target_value > 0 ? deal.target_value : waterfall.quotedPrice

  // 3. Upsert live Project into Supabase 'projects' table
  const projectPayload = {
    id: projectId,
    client_id: deal.client_id || null,
    name: projectName,
    service_type: deal.service_type || template.serviceType,
    status: "DISCOVERY",
    health: "GREEN",
    quoted_price: finalQuoted,
    floor_price: waterfall.floorPrice,
    direct_labour_cost: waterfall.directLabourCost,
    profit_margin_amount: waterfall.profitMarginAmount,
    base_cost: waterfall.projectBaseCost,
    commission_amount: waterfall.commissionAmount,
    deadline: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }

  const { error: projError } = await supabase.from("projects").upsert(projectPayload)
  if (projError) {
    console.error("Project upsert error:", projError.message)
  }

  // 4. Insert Project Stages, Tasks, and Subtasks
  for (let i = 0; i < calculatedStages.length; i++) {
    const s = calculatedStages[i]
    const stageId = crypto.randomUUID()

    const { data: stageRow } = await supabase
      .from("project_stages")
      .insert({
        id: stageId,
        project_id: projectId,
        stage_name: s.stageName,
        role_name: s.roleName,
        hrs_per_person: s.hrsPerPerson,
        num_people: s.numPeople,
        total_hours: s.totalHours,
        hourly_rate: s.hourlyRate,
        stage_cost: s.stageCost,
        sort_order: i,
        progress: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select("id")
      .single()

    const targetStageId = stageRow?.id || stageId

    if (s.tasks?.length) {
      for (let j = 0; j < s.tasks.length; j++) {
        const t = s.tasks[j]
        const taskId = crypto.randomUUID()

        const { data: taskRow } = await supabase
          .from("tasks")
          .insert({
            id: taskId,
            project_id: projectId,
            stage_id: targetStageId,
            name: t.name,
            description: t.description || "",
            status: "TODO",
            priority: t.priority || "P2",
            estimated_hours: t.estimatedHours || 8,
            sort_order: j,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .select("id")
          .single()

        const targetTaskId = taskRow?.id || taskId

        if (t.subtasks?.length) {
          for (let k = 0; k < t.subtasks.length; k++) {
            await supabase.from("subtasks").insert({
              id: crypto.randomUUID(),
              task_id: targetTaskId,
              project_id: projectId,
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

  // 5. Generate Milestone Invoices (40/30/30 split)
  const milestoneSplits = [
    { label: "Milestone 1: Project Kickoff & Advance", pct: 0.4 },
    { label: "Milestone 2: Alpha Concept & Design Review", pct: 0.3 },
    { label: "Milestone 3: Final Delivery & Asset Handoff", pct: 0.3 },
  ]

  for (let m = 0; m < milestoneSplits.length; m++) {
    const ms = milestoneSplits[m]
    const amount = Math.round(finalQuoted * ms.pct)
    const gst = Math.round(amount * 0.18)
    await supabase.from("invoices").insert({
      id: crypto.randomUUID(),
      project_id: projectId,
      invoice_number: `INV-2026-${String(crypto.randomInt(1000, 10000))}`,
      milestone_name: ms.label,
      amount: amount,
      total_amount: amount + gst,
      status: "NOT_INVOICED",
      due_date: new Date(Date.now() + (m + 1) * 20 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
  }

  // 6. Update Contract in Supabase with project_id (without .or() string interpolation)
  try {
    const nowIso = new Date().toISOString()
    await supabase
      .from("contracts")
      .update({ project_id: projectId, status: "ACTIVE", updated_at: nowIso })
      .eq("id", deal.id)
    await supabase
      .from("contracts")
      .update({ project_id: projectId, status: "ACTIVE", updated_at: nowIso })
      .eq("project_id", projectId)
  } catch (err) {
    console.warn("Contract project_id update notice:", err)
  }

  // 7. Update Memory Deal Record
  deal.deal_stage = "WON_SPAWNED"
  deal.project_id = projectId
  saveMemoryDeal(deal)

  return NextResponse.json({
    success: true,
    projectId,
    projectName,
    quotedPrice: finalQuoted,
    message: "Project spawned successfully with task hierarchy, stages, and document vault!",
  })
}
