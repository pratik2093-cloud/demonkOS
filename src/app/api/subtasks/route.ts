import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const taskId = new URL(req.url).searchParams.get("taskId")
  let query = supabase.from("subtasks").select("*").order("sort_order", { ascending: true })
  if (taskId) query = query.eq("task_id", taskId)

  const { data, error } = await query
  if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await req.json()
  const { taskId, projectId, name, estimatedHours, assignedTo } = body
  if (!name?.trim() || !taskId) {
    return NextResponse.json({ error: "name and taskId required" }, { status: 400 })
  }

  const now = new Date().toISOString()

  const { data, error } = await supabase.from("subtasks").insert({
    id:              crypto.randomUUID() as string,
    task_id:         taskId,
    project_id:      projectId ?? null,
    name:            name.trim(),
    status:          "TODO",
    priority:        "P4",
    estimated_hours: estimatedHours ?? 0.5,
    assigned_to:     assignedTo ?? null,
    sort_order:      0,
    created_at:      now,
    updated_at:      now,
  }).select().single()

  if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}
