import { NextRequest, NextResponse } from "next/server"
import { requireAuth, isUuid } from "@/lib/auth"

export async function GET(req: NextRequest) {
  const auth = await requireAuth()
  if (!auth.ok) return auth.response
  const { supabase } = auth.ctx

  const sp = new URL(req.url).searchParams
  const subtaskId = sp.get("subtaskId") ?? sp.get("subTaskId")
  if (subtaskId && !isUuid(subtaskId)) {
    return NextResponse.json({ error: "Invalid subtaskId" }, { status: 400 })
  }

  let query = supabase.from("microtasks").select("*").order("sort_order", { ascending: true })
  if (subtaskId) query = query.eq("subtask_id", subtaskId)

  const { data, error } = await query
  if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth()
  if (!auth.ok) return auth.response
  const { supabase } = auth.ctx

  const body = await req.json()
  // Accept both camelCase variants from the client component
  const subtaskId = body.subtaskId ?? body.subTaskId
  const taskId    = body.taskId ?? null
  const projectId = body.projectId ?? null
  const { name }  = body

  if (!name?.trim() || !subtaskId || !isUuid(subtaskId)) {
    return NextResponse.json({ error: "Valid name and subtaskId required" }, { status: 400 })
  }
  if (taskId && !isUuid(taskId)) return NextResponse.json({ error: "Invalid taskId" }, { status: 400 })
  if (projectId && !isUuid(projectId)) return NextResponse.json({ error: "Invalid projectId" }, { status: 400 })

  const now = new Date().toISOString()

  const { data, error } = await supabase.from("microtasks").insert({
    id:         crypto.randomUUID(),
    subtask_id: subtaskId,   // correct column name (not sub_task_id)
    task_id:    taskId,
    project_id: projectId,
    name:       String(name).trim().slice(0, 300),
    is_done:    false,
    sort_order: 0,
    created_at: now,
    updated_at: now,
  }).select().single()

  if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}
