import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { isUuid } from "@/lib/auth"

type Params = Promise<{ id: string }>

export async function PATCH(req: NextRequest, { params }: { params: Params }) {
  const { id } = await params
  if (!isUuid(id)) return NextResponse.json({ error: "Invalid timelog ID" }, { status: 400 })
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { data: userData } = await supabase.from("users").select("id, role").eq("supabase_id", user.id).single()
  const { data: timelog }  = await supabase.from("timelogs").select("user_id").eq("id", id).single()

  // Only Director/PM can edit another user's entry
  if (timelog?.user_id !== userData?.id && !["DIRECTOR", "PM"].includes(userData?.role ?? "")) {
    return NextResponse.json({ error: "Cannot edit another employee's timelog entry" }, { status: 403 })
  }

  const body = await req.json()
  const updates: Record<string, any> = {}
  if (body.hoursLogged !== undefined) {
    const hrs = parseFloat(body.hoursLogged)
    if (isNaN(hrs) || hrs <= 0) return NextResponse.json({ error: "Invalid hours" }, { status: 400 })
    updates.hours_logged = hrs
  }
  if (body.date !== undefined)       updates.date = body.date
  if (body.notes !== undefined)      updates.notes = body.notes
  if (body.taskId !== undefined)     updates.task_id = body.taskId
  if (body.subTaskId !== undefined)  updates.sub_task_id = body.subTaskId
  if (body.isBillable !== undefined) updates.is_billable = body.isBillable
  updates.updated_at = new Date().toISOString()

  const { error } = await supabase.from("timelogs").update(updates).eq("id", id)
  if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  return NextResponse.json({ success: true })
}

export async function DELETE(_req: NextRequest, { params }: { params: Params }) {
  const { id } = await params
  if (!isUuid(id)) return NextResponse.json({ error: "Invalid timelog ID" }, { status: 400 })
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { data: userData } = await supabase.from("users").select("id, role").eq("supabase_id", user.id).single()
  const { data: timelog }  = await supabase.from("timelogs").select("user_id").eq("id", id).single()

  if (timelog?.user_id !== userData?.id && !["DIRECTOR", "PM"].includes(userData?.role ?? "")) {
    return NextResponse.json({ error: "Cannot delete another employee's timelog entry" }, { status: 403 })
  }

  const { error } = await supabase.from("timelogs").delete().eq("id", id)
  if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  return NextResponse.json({ success: true })
}
