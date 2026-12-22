import { NextRequest, NextResponse } from "next/server"
import { requireAuth, isUuid } from "@/lib/auth"
import { createTaskSchema, validationErrorMessage } from "@/lib/validators"

export async function GET(req: NextRequest) {
  const auth = await requireAuth()
  if (!auth.ok) return auth.response
  const { supabase } = auth.ctx

  const { searchParams } = new URL(req.url)
  const projectId = searchParams.get("projectId")
  const stageId   = searchParams.get("stageId")
  if (projectId && !isUuid(projectId)) return NextResponse.json({ error: "Invalid projectId" }, { status: 400 })
  if (stageId && !isUuid(stageId))     return NextResponse.json({ error: "Invalid stageId" }, { status: 400 })

  let query = supabase
    .from("tasks")
    .select("*, project_stages(stage_name)")
    .order("created_at")
  if (projectId) query = query.eq("project_id", projectId)
  if (stageId)   query = query.eq("stage_id", stageId)

  const { data, error } = await query
  if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth()
  if (!auth.ok) return auth.response
  const { supabase } = auth.ctx

  const rawBody = await req.json()
  const parsed = createTaskSchema.safeParse(rawBody)
  if (!parsed.success) {
    return NextResponse.json({ error: validationErrorMessage(parsed.error) }, { status: 400 })
  }
  const { projectId, stageId, name, estimatedHours, assignedTo, startDate, dueDate } = parsed.data

  const now = new Date().toISOString()

  const { data, error } = await supabase.from("tasks").insert({
    id:              crypto.randomUUID(),
    project_id:      projectId,
    stage_id:        stageId ?? null,
    name,
    estimated_hours: estimatedHours,
    hours_logged:    0,
    status:          "NOT_STARTED",
    assigned_to:     assignedTo ?? null,
    start_date:      startDate ?? null,
    due_date:        dueDate ?? null,
    created_at:      now,
    updated_at:      now,
  }).select().single()

  if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}
