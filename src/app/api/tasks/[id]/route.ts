import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

type Params = Promise<{ id: string }>

export async function PATCH(req: NextRequest, { params }: { params: Params }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await req.json()
  const updates: Record<string, any> = {}
  if (body.name !== undefined)           updates.name = body.name
  if (body.status !== undefined)         updates.status = body.status
  if (body.estimatedHours !== undefined) updates.estimated_hours = body.estimatedHours
  if (body.assignedTo !== undefined)     updates.assigned_to = body.assignedTo
  if (body.startDate !== undefined)      updates.start_date = body.startDate
  if (body.dueDate !== undefined)        updates.due_date = body.dueDate
  updates.updated_at = new Date().toISOString()

  const { error } = await supabase.from("tasks").update(updates).eq("id", id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true })
}

export async function DELETE(_req: NextRequest, { params }: { params: Params }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { data: userData } = await supabase.from("users").select("role").eq("supabase_id", user.id).single()
  if (!["DIRECTOR", "PM"].includes(userData?.role ?? "")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  // Cascade delete subtasks and their microtasks
  const { data: subs } = await supabase.from("subtasks").select("id").eq("task_id", id)
  if (subs?.length) {
    const subIds = subs.map(s => s.id)
    await supabase.from("microtasks").delete().in("subtask_id", subIds)
    await supabase.from("subtasks").delete().in("id", subIds)
  }
  await supabase.from("timelogs").delete().eq("task_id", id)
  await supabase.from("tasks").delete().eq("id", id)

  return NextResponse.json({ success: true })
}
