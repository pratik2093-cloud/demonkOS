import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET(_req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { data: userData } = await supabase
    .from("users")
    .select("role")
    .eq("supabase_id", user.id)
    .single()

  const isManager = ["DIRECTOR", "PM"].includes(userData?.role ?? "")

  let query = supabase
    .from("leave_requests")
    .select("*")
    .order("created_at", { ascending: false })

  if (!isManager) {
    query = query.eq("user_id", user.id)
  }

  const { data, error } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data ?? [])
}

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await req.json()
  const { leaveType, startDate, endDate, reason } = body

  if (!leaveType || !startDate || !endDate) {
    return NextResponse.json({ error: "leaveType, startDate and endDate required" }, { status: 400 })
  }

  const now = new Date().toISOString()

  const { data, error } = await supabase
    .from("leave_requests")
    .insert({
      id: crypto.randomUUID(),
      user_id: user.id,
      leave_type: leaveType,
      start_date: startDate,
      end_date: endDate,
      reason: reason || null,
      status: "PENDING",
      created_at: now,
      updated_at: now,
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}
