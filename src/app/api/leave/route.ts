import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

export async function GET(_req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { data: userData } = await supabase
    .from("users")
    .select("id, role, supabase_id")
    .or(`supabase_id.eq.${user.id},id.eq.${user.id}`)
    .maybeSingle()

  const isManager = ["DIRECTOR", "PM"].includes(userData?.role ?? "")
  const targetUserId = userData?.id || user.id

  let query = supabase
    .from("leave_requests")
    .select("*")
    .order("created_at", { ascending: false })

  if (!isManager) {
    query = query.or(`user_id.eq.${targetUserId},user_id.eq.${user.id}`)
  }

  const { data, error } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data ?? [])
}

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { data: userData } = await supabase
    .from("users")
    .select("id, name, supabase_id")
    .or(`supabase_id.eq.${user.id},id.eq.${user.id}`)
    .maybeSingle()

  const targetUserId = userData?.id || user.id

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
      user_id: targetUserId,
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
