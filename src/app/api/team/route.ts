import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { data: members, error } = await supabase
    .from("users")
    .select("id, name, role, email, avatar_url, created_at")
    .order("name")

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(members)
}

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  // Role check: Only DIRECTOR or PM can add team members
  const { data: currentUser } = await supabase
    .from("users")
    .select("role")
    .eq("supabase_id", user.id)
    .single()

  if (currentUser?.role !== "DIRECTOR" && currentUser?.role !== "PM") {
    return NextResponse.json({ error: "Forbidden: Only Director or PM can add team members" }, { status: 403 })
  }

  const body = await req.json()
  const { name, email, role, avatarUrl } = body

  if (!name?.trim() || !email?.trim()) {
    return NextResponse.json({ error: "Name and email are required" }, { status: 400 })
  }

  const newUserId = crypto.randomUUID()

  const { data: newMember, error } = await supabase
    .from("users")
    .insert({
      id: newUserId,
      supabase_id: newUserId, // placeholder until auth invite login
      name: name.trim(),
      email: email.trim().toLowerCase(),
      role: role || "DESIGNER",
      avatar_url: avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name.trim())}`,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .select("id, name, role, email, avatar_url, created_at")
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  // Audit log
  try {
    await supabase.from("audit_logs").insert({
      id: crypto.randomUUID(),
      user_id: user.id,
      user_email: user.email,
      action: "USER_INVITED",
      resource_type: "TEAM_MEMBER",
      resource_id: newUserId,
      status: "SUCCESS",
      details_json: { name: name.trim(), email: email.trim(), role: role || "DESIGNER" },
      created_at: new Date().toISOString(),
    })
  } catch (_) {}

  return NextResponse.json(newMember, { status: 201 })
}
