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
  if (body.name !== undefined)           updates.name            = body.name
  if (body.status !== undefined)         updates.status          = body.status
  if (body.estimatedHours !== undefined) updates.estimated_hours = body.estimatedHours
  if (body.assignedTo !== undefined)     updates.assigned_to     = body.assignedTo
  updates.updated_at = new Date().toISOString()

  const { error } = await supabase.from("subtasks").update(updates).eq("id", id)
  if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  return NextResponse.json({ success: true })
}

export async function DELETE(_req: NextRequest, { params }: { params: Params }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  // Delete microtasks first, then subtask
  await supabase.from("microtasks").delete().eq("subtask_id", id)
  await supabase.from("timelogs").delete().eq("sub_task_id", id)
  const { error } = await supabase.from("subtasks").delete().eq("id", id)
  if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  return NextResponse.json({ success: true })
}
