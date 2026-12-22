import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { isUuid } from "@/lib/auth"

type Params = Promise<{ id: string }>

export async function GET(_req: NextRequest, { params }: { params: Params }) {
  const { id } = await params
  if (!isUuid(id)) return NextResponse.json({ error: "Invalid task ID" }, { status: 400 })
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  // 1. Fetch Task with Project and Stage
  const { data: task, error: taskError } = await supabase
    .from("tasks")
    .select("*, projects(id, name, service_type), project_stages(id, stage_name)")
    .eq("id", id)
    .maybeSingle()

  if (taskError || !task) {
    return NextResponse.json({ error: "Task not found" }, { status: 404 })
  }

  // 2. Fetch Subtasks, Microtasks, Task Comments (from audit_logs), and Assets
  const [
    { data: subtasks },
    { data: microtasks },
    { data: comments },
    { data: assets },
  ] = await Promise.all([
    supabase.from("subtasks").select("*").eq("task_id", id).order("sort_order"),
    supabase.from("microtasks").select("*").eq("task_id", id),
    supabase.from("audit_logs").select("*").eq("resource_id", id).eq("action", "TASK_COMMENT").order("created_at", { ascending: false }),
    supabase.from("assets").select("*").eq("project_id", task.project_id).order("created_at", { ascending: false }),
  ])

  // Also query microtasks linked via subtasks if task_id wasn't populated on microtasks
  let allMicrotasks = microtasks || []
  if (subtasks && subtasks.length > 0) {
    const subIds = subtasks.map(s => s.id)
    const { data: subMicros } = await supabase.from("microtasks").select("*").in("subtask_id", subIds)
    if (subMicros && subMicros.length > 0) {
      allMicrotasks = [...allMicrotasks, ...subMicros.filter(sm => !allMicrotasks.some(m => m.id === sm.id))]
    }
  }

  // Format comments
  const formattedComments = (comments || []).map((c: any) => ({
    id: c.id,
    authorName: c.details_json?.authorName || c.user_email?.split("@")[0] || "Team Member",
    authorEmail: c.user_email,
    comment: c.details_json?.comment || "",
    createdAt: c.created_at,
  }))

  return NextResponse.json({
    task,
    subtasks: subtasks || [],
    microtasks: allMicrotasks,
    comments: formattedComments,
    assets: assets || [],
  })
}

export async function PATCH(req: NextRequest, { params }: { params: Params }) {
  const { id } = await params
  if (!isUuid(id)) return NextResponse.json({ error: "Invalid task ID" }, { status: 400 })
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await req.json()
  const updates: Record<string, any> = {}
  if (body.name !== undefined)           updates.name = body.name
  if (body.description !== undefined)    updates.description = body.description
  if (body.status !== undefined)         updates.status = body.status
  if (body.priority !== undefined)       updates.priority = body.priority
  if (body.estimatedHours !== undefined) updates.estimated_hours = body.estimatedHours
  if (body.actualHours !== undefined)    updates.actual_hours = body.actualHours
  if (body.assignedTo !== undefined)     updates.assigned_to = body.assignedTo
  if (body.stageId !== undefined)        updates.stage_id = body.stageId || null
  if (body.startDate !== undefined)      updates.start_date = body.startDate
  if (body.dueDate !== undefined)        updates.due_date = body.dueDate
  updates.updated_at = new Date().toISOString()

  const { data, error } = await supabase
    .from("tasks")
    .update(updates)
    .eq("id", id)
    .select()
    .single()

  if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  return NextResponse.json({ success: true, task: data })
}

export async function DELETE(_req: NextRequest, { params }: { params: Params }) {
  const { id } = await params
  if (!isUuid(id)) return NextResponse.json({ error: "Invalid task ID" }, { status: 400 })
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
