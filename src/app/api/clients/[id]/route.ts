import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

type Params = Promise<{ id: string }>

export async function PATCH(req: NextRequest, { params }: { params: Params }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { data: userData } = await supabase.from("users").select("role").eq("supabase_id", user.id).single()
  if (!["DIRECTOR", "PM"].includes(userData?.role ?? "")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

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
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { data: userData } = await supabase.from("users").select("role").eq("supabase_id", user.id).single()
  if (userData?.role !== "DIRECTOR") {
    return NextResponse.json({ error: "Only Director can delete clients" }, { status: 403 })
  }

  const { error } = await supabase.from("clients").delete().eq("id", id)
  if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  return NextResponse.json({ success: true })
}
