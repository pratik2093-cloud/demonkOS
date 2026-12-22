import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const projectId = searchParams.get("projectId")
  const stageId   = searchParams.get("stageId")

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
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await req.json()
  const { projectId, stageId, name, estimatedHours, assignedTo, startDate, dueDate } = body
  if (!name?.trim() || !projectId) {
    return NextResponse.json({ error: "name and projectId required" }, { status: 400 })
  }

  const now = new Date().toISOString()

  const { data, error } = await supabase.from("tasks").insert({
    id:              crypto.randomUUID(),
    project_id:      projectId,
    stage_id:        stageId ?? null,
    name:            name.trim(),
    estimated_hours: estimatedHours ?? 1,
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
