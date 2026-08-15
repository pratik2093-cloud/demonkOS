import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const date = searchParams.get("date") || new Date().toISOString().split("T")[0]

  // Fetch today's attendance for all team members
  const { data: attendanceList, error } = await supabase
    .from("attendance")
    .select("*, users(name, role, email)")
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

  const body = await req.json()
  const { action, notes } = body // action: 'CHECK_IN' | 'CHECK_OUT'
  const todayStr = new Date().toISOString().split("T")[0]
  const now = new Date().toISOString()

  // Find today's record
  const { data: existing } = await supabase
    .from("attendance")
    .select("*")
    .eq("user_id", user.id)
    .eq("date", todayStr)
    .maybeSingle()

  if (action === "CHECK_IN") {
    if (existing?.check_in) {
      return NextResponse.json({ error: "Already checked in today", record: existing }, { status: 400 })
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
          user_id: user.id,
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
  } else if (action === "CHECK_OUT") {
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

  return NextResponse.json({ error: "Invalid action" }, { status: 400 })
}
