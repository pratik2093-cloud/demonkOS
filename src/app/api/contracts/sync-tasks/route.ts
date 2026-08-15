import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { calculateStage, calculateWaterfall } from "@/lib/pricing"

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await req.json()
  const { projectId, stages, contractId } = body

  if (!projectId || !stages?.length) {
    return NextResponse.json({ error: "projectId and stages required" }, { status: 400 })
  }

  // Calculate pricing waterfall from stages
  const calculatedStages = stages.map((s: any, idx: number) => ({
    ...calculateStage({
      id: s.id || `stage-${idx}`,
      stageName: s.stageName,
      roleName: s.roleName,
      hrsPerPerson: Number(s.hrsPerPerson) || 0,
      numPeople: Number(s.numPeople) || 1,
      hourlyRate: Number(s.hourlyRate) || 1500,
      sortOrder: idx,
    }),
    tasks: s.tasks || [],
  }))

  const waterfall = calculateWaterfall(calculatedStages, 25, 5, 10)

  // 1. Update Project pricing
  await supabase
    .from("projects")
    .update({
      direct_labour_cost: waterfall.directLabourCost,
      profit_margin_amount: waterfall.profitMarginAmount,
      base_cost: waterfall.projectBaseCost,
      commission_amount: waterfall.commissionAmount,
      subtotal_cost: waterfall.finalCostBeforeNeg,
      negotiation_buffer_amount: waterfall.quotedPrice - waterfall.finalCostBeforeNeg,
      final_cost_before_neg: waterfall.finalCostBeforeNeg,
      quoted_price: waterfall.quotedPrice,
      floor_price: waterfall.floorPrice,
      updated_at: new Date().toISOString(),
    })
    .eq("id", projectId)

  // 2. Insert/Upsert project_stages, tasks, and subtasks
  for (let i = 0; i < calculatedStages.length; i++) {
    const s = calculatedStages[i]
    const stageId = crypto.randomUUID()

    const { data: stageRow, error: stgErr } = await supabase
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

    if (stgErr) {
      console.warn("Stage sync notice:", stgErr.message)
      continue
    }

    // Insert tasks for this stage
    if (s.tasks?.length) {
      for (let j = 0; j < s.tasks.length; j++) {
        const t = s.tasks[j]
        const taskId = crypto.randomUUID()

        const { data: taskRow } = await supabase
          .from("tasks")
          .insert({
            id: taskId,
            project_id: projectId,
            stage_id: stageRow.id,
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

        // Insert subtasks if present
        if (taskRow && t.subtasks?.length) {
          const subtaskRows = t.subtasks.map((stName: string, k: number) => ({
            id: crypto.randomUUID(),
            task_id: taskRow.id,
            project_id: projectId,
            name: typeof stName === "string" ? stName : (stName as any).name || "Subtask",
            is_done: false,
            sort_order: k,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          }))

          await supabase.from("subtasks").insert(subtaskRows)
        }
      }
    }
  }

  // 3. Record Audit Log
  try {
    await supabase.from("audit_logs").insert({
      id: crypto.randomUUID(),
      user_id: user.id,
      user_email: user.email,
      action: "PROJECT_UPDATED",
      resource_type: "SOW_TASK_SYNC",
      resource_id: projectId,
      status: "SUCCESS",
      details_json: { stagesCount: calculatedStages.length, quotedPrice: waterfall.quotedPrice, contractId },
      created_at: new Date().toISOString(),
    })
  } catch (_) {}

  return NextResponse.json({
    success: true,
    stagesCount: calculatedStages.length,
    waterfall,
  })
}
