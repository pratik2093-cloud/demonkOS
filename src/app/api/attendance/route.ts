import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

export async function GET(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const date = searchParams.get("date") || new Date().toISOString().split("T")[0]

  // Fetch today's attendance for all team members
  const { data: attendanceList, error } = await supabase
    .from("attendance")
    .select("*, users(id, name, role, email)")
    .eq("date", date)

  if (error) {
    // If foreign key relation isn't present, fallback query
    const { data: fallback, error: fbErr } = await supabase
      .from("attendance")
      .select("*")
      .eq("date", date)

    if (fbErr) return NextResponse.json({ error: fbErr.message }, { status: 500 })
    return NextResponse.json(fallback ?? [])
  }

  return NextResponse.json(attendanceList ?? [])
}

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  // Resolve user DB record
  const { data: dbUser } = await supabase
    .from("users")
    .select("id, name, role, supabase_id")
    .or(`supabase_id.eq.${user.id},id.eq.${user.id}`)
    .maybeSingle()

  const targetUserId = dbUser?.id || user.id
  const userIdsToCheck = [targetUserId, user.id].filter(Boolean)

  const body = await req.json().catch(() => ({}))
  const rawAction = (body.action || "").toString().toUpperCase().replace("-", "_")
  const { notes } = body
  const todayStr = new Date().toISOString().split("T")[0]
  const now = new Date().toISOString()

  // Find today's record matching any of user's IDs
  const { data: existingRecords } = await supabase
    .from("attendance")
    .select("*")
    .in("user_id", userIdsToCheck)
    .eq("date", todayStr)

  const existing = existingRecords?.[0] || null

  if (rawAction === "CHECK_IN" || rawAction === "CLOCK_IN") {
    if (existing?.check_in && !existing?.check_out) {
      return NextResponse.json({ error: "Already checked in today", record: existing }, { status: 200 })
    }

    if (existing) {
      const { data, error } = await supabase
        .from("attendance")
        .update({ check_in: now, status: "PRESENT", notes: notes || existing.notes, updated_at: now })
        .eq("id", existing.id)
        .select()
        .single()
      if (error) return NextResponse.json({ error: error.message }, { status: 500 })
      return NextResponse.json(data)
    } else {
      const { data, error } = await supabase
        .from("attendance")
        .insert({
          id: crypto.randomUUID(),
          user_id: targetUserId,
          date: todayStr,
          check_in: now,
          status: "PRESENT",
          notes: notes || null,
          created_at: now,
          updated_at: now,
        })
        .select()
        .single()
      if (error) return NextResponse.json({ error: error.message }, { status: 500 })
      return NextResponse.json(data, { status: 201 })
    }
  } else if (rawAction === "CHECK_OUT" || rawAction === "CLOCK_OUT") {
    if (!existing?.check_in) {
      return NextResponse.json({ error: "Must check in before checking out" }, { status: 400 })
    }

    const { data, error } = await supabase
      .from("attendance")
      .update({ check_out: now, updated_at: now })
      .eq("id", existing.id)
      .select()
      .single()

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json(data)
  }

  return NextResponse.json({ error: `Invalid action: ${body.action}` }, { status: 400 })
}
