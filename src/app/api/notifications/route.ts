import { NextRequest, NextResponse } from "next/server"
import { requireAuth, isUuid } from "@/lib/auth"

export async function GET(req: NextRequest) {
  const auth = await requireAuth()
  if (!auth.ok) return auth.response
  const { supabase, user, appUserId } = auth.ctx

  const { searchParams } = new URL(req.url)
  const unreadOnly = searchParams.get("unread") === "true"

  const allowedUserIds = Array.from(new Set([user.id, appUserId, "all"]))
  let query = supabase
    .from("notifications")
    .select("*")
    .in("user_id", allowedUserIds)
    .order("created_at", { ascending: false })
    .limit(40)

  if (unreadOnly) {
    query = query.eq("is_read", false)
  }

  const { data, error } = await query
  if (error) return NextResponse.json({ error: "Failed to load notifications" }, { status: 500 })
  return NextResponse.json(data ?? [])
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAuth()
  if (!auth.ok) return auth.response
  const { supabase, user, appUserId } = auth.ctx

  const body = await req.json()
  const { id, markAllRead } = body
  const allowedUserIds = Array.from(new Set([user.id, appUserId, "all"]))

  if (markAllRead) {
    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .in("user_id", allowedUserIds)

    if (error) return NextResponse.json({ error: "Failed to update notifications" }, { status: 500 })
    return NextResponse.json({ success: true })
  }

  if (id) {
    if (typeof id !== "string" || !isUuid(id)) {
      return NextResponse.json({ error: "Invalid notification ID" }, { status: 400 })
    }
    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("id", id)
      .in("user_id", allowedUserIds)

    if (error) return NextResponse.json({ error: "Failed to update notification" }, { status: 500 })
    return NextResponse.json({ success: true })
  }

  return NextResponse.json({ error: "id or markAllRead required" }, { status: 400 })
}
