import { NextRequest, NextResponse } from "next/server"
import { requireAuth, isUuid } from "@/lib/auth"

type Params = Promise<{ id: string }>

export async function PATCH(req: NextRequest, { params }: { params: Params }) {
  const auth = await requireAuth()
  if (!auth.ok) return auth.response
  const { supabase } = auth.ctx
  const { id } = await params
  if (!isUuid(id)) return NextResponse.json({ error: "Invalid checklist ID" }, { status: 400 })

  const body = await req.json()
  const updates: Record<string, any> = {}
  if (body.is_done !== undefined)        updates.is_done = Boolean(body.is_done)
  if (body.checklistItem !== undefined)  updates.checklist_item = String(body.checklistItem).slice(0, 500)
  if (body.taskId !== undefined)         updates.task_id = body.taskId

  const { error } = await supabase.from("process_checklists").update(updates).eq("id", id)
  if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  return NextResponse.json({ success: true })
}

export async function DELETE(_req: NextRequest, { params }: { params: Params }) {
  const auth = await requireAuth()
  if (!auth.ok) return auth.response
  const { supabase } = auth.ctx
  const { id } = await params
  if (!isUuid(id)) return NextResponse.json({ error: "Invalid checklist ID" }, { status: 400 })

  const { error } = await supabase.from("process_checklists").delete().eq("id", id)
  if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  return NextResponse.json({ success: true })
}
