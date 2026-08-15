import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const [{ data: globalRates }, { data: serviceRates }] = await Promise.all([
    supabase.from("global_rates").select("*").order("sort_order"),
    supabase.from("rate_cards").select("*").order("service_type"),
  ])

  return NextResponse.json({ globalRates: globalRates ?? [], serviceRates: serviceRates ?? [] })
}

export async function PATCH(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { data: userData } = await supabase.from("users").select("role").eq("supabase_id", user.id).single()
  if (userData?.role !== "DIRECTOR") {
    return NextResponse.json({ error: "Only Directors can edit rate cards" }, { status: 403 })
  }

  const admin = await createAdminClient()
  const body = await req.json()
  const { type, id, updates } = body

  if (type === "global") {
    const { error } = await admin.from("global_rates").update(updates).eq("id", id)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  } else if (type === "service") {
    const { error } = await admin.from("rate_cards").update(updates).eq("id", id)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  } else {
    return NextResponse.json({ error: "Invalid type" }, { status: 400 })
  }

  return NextResponse.json({ success: true })
}
