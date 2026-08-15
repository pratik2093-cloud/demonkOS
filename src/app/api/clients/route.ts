import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET(_req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { data, error } = await supabase
    .from("clients")
    .select("*, projects(id, name, status, quoted_price, created_at)")
    .order("name")

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { data: userData } = await supabase.from("users").select("role").eq("supabase_id", user.id).single()
  if (!["DIRECTOR", "PM"].includes(userData?.role ?? "")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const body = await req.json()
  const { name, contactPerson, designation, phone, email, location, industry, gstNumber, notes } = body

  if (!name?.trim()) return NextResponse.json({ error: "Name required" }, { status: 400 })

  const now = new Date().toISOString()

  const { data, error } = await supabase.from("clients").insert({
    id:             crypto.randomUUID(),
    name:           name.trim(),
    contact_person: contactPerson ?? null,
    designation:    designation ?? null,
    phone:          phone ?? null,
    email:          email ?? null,
    location:       location ?? null,
    industry:       industry ?? null,
    gst_number:     gstNumber ?? null,
    notes:          notes ?? null,
    relationship_stage: "PROSPECT",
    health_score:   100,
    created_at:     now,
    updated_at:     now,
  }).select().single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}
