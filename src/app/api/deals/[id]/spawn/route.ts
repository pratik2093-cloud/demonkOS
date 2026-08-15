import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { MASTER_TEMPLATES } from "@/lib/templates"
import { calculateStage, calculateWaterfall } from "@/lib/pricing"
import { getMemoryDeal, saveMemoryDeal } from "@/lib/deals_store"

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const deal = getMemoryDeal(id)
  if (!deal) return NextResponse.json({ error: "Deal not found" }, { status: 404 })

  const template =
    MASTER_TEMPLATES.find(t => t.id === deal.template_id) || MASTER_TEMPLATES[0]

  const projectId = crypto.randomUUID()
  const projectName = deal.title.includes("—") ? deal.title.split("—")[0].trim() : deal.title

  // 1. Calculate pricing waterfall from master template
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

  // 2. Insert live Project into Supabase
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
    negotiation_buffer_amount: waterfall.quotedPrice - waterfall.finalCostBeforeNeg,
    start_date: new Date().toISOString(),
    end_date: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }

  await supabase.from("projects").insert(projectPayload)

  // 3. Insert Project Stages, Tasks, and Subtasks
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
              is_done: false,
              sort_order: k,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            })
          }
        }
      }
    }
  }

  // 4. Generate Milestone Invoices (40/30/30 split)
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
      invoice_number: `INV-2026-${String(Math.floor(Math.random() * 9000) + 1000)}`,
      milestone_name: ms.label,
      amount: amount,
      total_amount: amount + gst,
      status: m === 0 ? "NOT_INVOICED" : "NOT_INVOICED",
      due_date: new Date(Date.now() + (m + 1) * 20 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
  }

  // 5. Update Deal Record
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
