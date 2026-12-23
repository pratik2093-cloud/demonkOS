import { NextRequest, NextResponse } from "next/server"
import { requireAuth, isUuid } from "@/lib/auth"

export async function GET(req: NextRequest) {
  const auth = await requireAuth()
  if (!auth.ok) return auth.response
  const { supabase } = auth.ctx

  const taskId = new URL(req.url).searchParams.get("taskId")
  if (taskId && !isUuid(taskId)) {
    return NextResponse.json({ error: "Invalid taskId" }, { status: 400 })
  }
  let query = supabase.from("subtasks").select("*").order("sort_order", { ascending: true })
  if (taskId) query = query.eq("task_id", taskId)

  const { data, error } = await query
  if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth()
  if (!auth.ok) return auth.response
  const { supabase } = auth.ctx

  const body = await req.json()
  const { taskId, projectId, name, estimatedHours, assignedTo } = body
  if (!name?.trim() || !taskId || !isUuid(taskId)) {
    return NextResponse.json({ error: "Valid name and taskId required" }, { status: 400 })
  }
  if (projectId && !isUuid(projectId)) return NextResponse.json({ error: "Invalid projectId" }, { status: 400 })
  if (assignedTo && !isUuid(assignedTo)) return NextResponse.json({ error: "Invalid assignedTo" }, { status: 400 })

  const est = estimatedHours !== undefined ? Number(estimatedHours) : 0.5
  if (!Number.isFinite(est) || est <= 0 || est > 1000) {
    return NextResponse.json({ error: "Invalid estimatedHours" }, { status: 400 })
  }

  const now = new Date().toISOString()

  const { data, error } = await supabase.from("subtasks").insert({
    id:              crypto.randomUUID() as string,
    task_id:         taskId,
    project_id:      projectId ?? null,
    name:            String(name).trim().slice(0, 300),
    status:          "TODO",
    priority:        "P4",
    estimated_hours: est,
    assigned_to:     assignedTo ?? null,
    sort_order:      0,
    created_at:      now,
    updated_at:      now,
  }).select().single()

  if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}
