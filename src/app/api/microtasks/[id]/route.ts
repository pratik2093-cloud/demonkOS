import { NextRequest, NextResponse } from "next/server"
import { requireAuth, isUuid } from "@/lib/auth"

type Params = Promise<{ id: string }>

export async function PATCH(req: NextRequest, { params }: { params: Params }) {
  const auth = await requireAuth()
  if (!auth.ok) return auth.response
  const { supabase } = auth.ctx
  const { id } = await params
  if (!isUuid(id)) return NextResponse.json({ error: "Invalid microtask ID" }, { status: 400 })

  const body = await req.json()
  const updates: Record<string, any> = {}
  if (body.is_done !== undefined) updates.is_done = Boolean(body.is_done)
  if (body.name !== undefined)    updates.name    = String(body.name).slice(0, 300)
  updates.updated_at = new Date().toISOString()

  const { error } = await supabase.from("microtasks").update(updates).eq("id", id)
  if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  return NextResponse.json({ success: true })
}

export async function DELETE(_req: NextRequest, { params }: { params: Params }) {
  const auth = await requireAuth()
  if (!auth.ok) return auth.response
  const { supabase } = auth.ctx
  const { id } = await params
  if (!isUuid(id)) return NextResponse.json({ error: "Invalid microtask ID" }, { status: 400 })

  const { error } = await supabase.from("microtasks").delete().eq("id", id)
  if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  return NextResponse.json({ success: true })
}
