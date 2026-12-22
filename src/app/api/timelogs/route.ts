import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const projectId = searchParams.get("projectId")
  const userId    = searchParams.get("userId")
  const taskId    = searchParams.get("taskId")
  const dateFrom  = searchParams.get("dateFrom")
  const dateTo    = searchParams.get("dateTo")

  let query = supabase
    .from("timelogs")
    .select("*, users(name, role), tasks(name), subtasks(name)")
    .order("date", { ascending: false })
    .order("created_at", { ascending: false })

  if (projectId) query = query.eq("project_id", projectId)
  if (userId)    query = query.eq("user_id", userId)
  if (taskId)    query = query.eq("task_id", taskId)
  if (dateFrom)  query = query.gte("date", dateFrom)
  if (dateTo)    query = query.lte("date", dateTo)

  const { data, error } = await query
  if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await req.json()
  const { projectId, taskId, subTaskId, date, hoursLogged, notes, isBillable } = body

  if (!projectId || !hoursLogged || !date) {
    return NextResponse.json({ error: "projectId, hoursLogged, and date are required" }, { status: 400 })
  }

  const hrs = parseFloat(hoursLogged)
  if (isNaN(hrs) || hrs <= 0) {
    return NextResponse.json({ error: "hoursLogged must be a positive number" }, { status: 400 })
  }
  if (hrs > 24) {
    return NextResponse.json({ error: "hoursLogged cannot exceed 24 hours in a single entry" }, { status: 400 })
  }

  const { data: userData } = await supabase.from("users").select("id, role").eq("supabase_id", user.id).single()
  if (!userData) return NextResponse.json({ error: "User not found" }, { status: 404 })

  // Build insert — sub_task_id only if column exists (after migration)
  const insertData: Record<string, any> = {
    user_id:    userData.id,
    project_id: projectId,
    task_id:    taskId ?? null,
    date,
    hours_logged: hrs,
    notes:      notes ?? null,
    is_billable: isBillable !== false,
  }

  // Only add sub_task_id if provided (column must exist from migration)
  if (subTaskId) insertData.sub_task_id = subTaskId

  const { data, error } = await supabase.from("timelogs").insert(insertData).select().single()
  if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}
