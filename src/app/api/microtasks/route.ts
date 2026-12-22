import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const subtaskId = new URL(req.url).searchParams.get("subtaskId") ??
                    new URL(req.url).searchParams.get("subTaskId")

  let query = supabase.from("microtasks").select("*").order("sort_order", { ascending: true })
  if (subtaskId) query = query.eq("subtask_id", subtaskId)

  const { data, error } = await query
  if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await req.json()
  // Accept both camelCase variants from the client component
  const subtaskId = body.subtaskId ?? body.subTaskId
  const taskId    = body.taskId ?? null
  const projectId = body.projectId ?? null
  const { name }  = body

  if (!name?.trim() || !subtaskId) {
    return NextResponse.json({ error: "name and subtaskId required" }, { status: 400 })
  }

  const now = new Date().toISOString()

  const { data, error } = await supabase.from("microtasks").insert({
    id:         crypto.randomUUID(),
    subtask_id: subtaskId,   // correct column name (not sub_task_id)
    task_id:    taskId,
    project_id: projectId,
    name:       name.trim(),
    is_done:    false,
    sort_order: 0,
    created_at: now,
    updated_at: now,
  }).select().single()

  if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}
