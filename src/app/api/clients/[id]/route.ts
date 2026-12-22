import { NextRequest, NextResponse } from "next/server"
import { requireRole, isUuid } from "@/lib/auth"

type Params = Promise<{ id: string }>

export async function PATCH(req: NextRequest, { params }: { params: Params }) {
  const auth = await requireRole(["DIRECTOR", "PM"])
  if (!auth.ok) return auth.response
  const { supabase } = auth.ctx
  const { id } = await params
  if (!isUuid(id)) return NextResponse.json({ error: "Invalid client ID" }, { status: 400 })

  const body = await req.json()
  const updates: Record<string, any> = { updated_at: new Date().toISOString() }

  const map: Record<string, string> = {
    name: "name", contactPerson: "contact_person", designation: "designation",
    phone: "phone", email: "email", location: "location", industry: "industry",
    gstNumber: "gst_number", notes: "notes", relationshipStage: "relationship_stage",
    healthScore: "health_score", lastContact: "last_contact", followUpDate: "follow_up_date",
  }

  for (const [jsKey, dbKey] of Object.entries(map)) {
    if (body[jsKey] !== undefined) updates[dbKey] = body[jsKey]
  }

  const { error } = await supabase.from("clients").update(updates).eq("id", id)
  if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  return NextResponse.json({ success: true })
}

export async function DELETE(_req: NextRequest, { params }: { params: Params }) {
  const auth = await requireRole(["DIRECTOR"])
  if (!auth.ok) return auth.response
  const { supabase } = auth.ctx
  const { id } = await params
  if (!isUuid(id)) return NextResponse.json({ error: "Invalid client ID" }, { status: 400 })

  const { error } = await supabase.from("clients").delete().eq("id", id)
  if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  return NextResponse.json({ success: true })
}
