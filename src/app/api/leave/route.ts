import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

async function resolveCurrentUser(supabase: Awaited<ReturnType<typeof createClient>>, authUserId: string) {
  let { data } = await supabase
    .from("users")
    .select("id, name, role, supabase_id")
    .eq("supabase_id", authUserId)
    .maybeSingle()

  if (!data) {
    const res = await supabase
      .from("users")
      .select("id, name, role, supabase_id")
      .eq("id", authUserId)
      .maybeSingle()
    data = res.data
  }
  return data
}

export async function GET(_req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const userData = await resolveCurrentUser(supabase, user.id)
  const isManager = ["DIRECTOR", "PM"].includes(userData?.role ?? "")
  const targetUserId = userData?.id || user.id

  let query = supabase
    .from("leave_requests")
    .select("*")
    .order("created_at", { ascending: false })

  if (!isManager) {
    query = query.in("user_id", Array.from(new Set([targetUserId, user.id])))
  }

  const { data, error } = await query
  if (error) return NextResponse.json({ error: "Failed to load leave requests" }, { status: 500 })
  return NextResponse.json(data ?? [])
}

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const userData = await resolveCurrentUser(supabase, user.id)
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
      leave_type: String(leaveType).slice(0, 40),
      start_date: startDate,
      end_date: endDate,
      reason: reason ? String(reason).slice(0, 1000) : null,
      status: "PENDING",
      created_at: now,
      updated_at: now,
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: "Failed to create leave request" }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}
