import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  // Role guard: Only Director and PM can view full audit logs
  const { data: userData } = await supabase
    .from("users")
    .select("role")
    .eq("supabase_id", user.id)
    .single()

  if (!["DIRECTOR", "PM"].includes(userData?.role ?? "")) {
    return NextResponse.json({ error: "Forbidden: Security logs are restricted to Directors and PMs" }, { status: 403 })
  }

  const { searchParams } = new URL(req.url)
  const action = searchParams.get("action")
  const status = searchParams.get("status")
  const limit = parseInt(searchParams.get("limit") || "100")

  let query = supabase
    .from("audit_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit)

  if (action && action !== "ALL") query = query.eq("action", action)
  if (status && status !== "ALL") query = query.eq("status", status)

  const { data, error } = await query
  if (error) {
    // If table doesn't exist yet, return empty list gracefully
    return NextResponse.json([])
  }
  return NextResponse.json(data ?? [])
}

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const body = await req.json()
  const { action, resourceType, resourceId, details, status } = body

  if (!action || !resourceType) {
    return NextResponse.json({ error: "action and resourceType required" }, { status: 400 })
  }

  const { data: { user } } = await supabase.auth.getUser()
  const ip = req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "127.0.0.1"
  const userAgent = req.headers.get("user-agent") || ""
  const now = new Date().toISOString()

  const { data, error } = await supabase
    .from("audit_logs")
    .insert({
      id: crypto.randomUUID(),
      user_id: user?.id || "anonymous_or_public",
      user_email: user?.email || null,
      action,
      resource_type: resourceType,
      resource_id: resourceId || null,
      ip_address: ip.split(",")[0].trim(),
      user_agent: userAgent,
      status: status || "SUCCESS",
      details_json: details || {},
      created_at: now,
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}
