import { NextRequest, NextResponse } from "next/server"
import { requireAuth, requireRole } from "@/lib/auth"
import { checkRateLimit, rateLimitResponse } from "@/lib/rate_limit"

const ALLOWED_STATUSES = new Set(["SUCCESS", "WARNING", "SECURITY_ALERT", "FAILED"])

export async function GET(req: NextRequest) {
  const auth = await requireRole(["DIRECTOR", "PM"])
  if (!auth.ok) return auth.response
  const { supabase } = auth.ctx

  const { searchParams } = new URL(req.url)
  const action = searchParams.get("action")
  const status = searchParams.get("status")
  const parsedLimit = parseInt(searchParams.get("limit") || "100", 10)
  const limit = Number.isFinite(parsedLimit) ? Math.min(Math.max(parsedLimit, 1), 500) : 100

  let query = supabase
    .from("audit_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit)

  if (action && action !== "ALL") query = query.eq("action", action)
  if (status && status !== "ALL") query = query.eq("status", status)

  const { data, error } = await query
  if (error) {
    return NextResponse.json([])
  }
  return NextResponse.json(data ?? [])
}

export async function POST(req: NextRequest) {
  // Require authentication so anonymous callers cannot forge/flood audit logs
  const auth = await requireAuth()
  if (!auth.ok) return auth.response
  const { supabase, user } = auth.ctx

  const rl = checkRateLimit(`audit-log:${user.id}`, 60, 60 * 1000)
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec)

  const body = await req.json()
  const { action, resourceType, resourceId, details, status } = body

  if (!action || typeof action !== "string" || !resourceType || typeof resourceType !== "string") {
    return NextResponse.json({ error: "action and resourceType required" }, { status: 400 })
  }

  const safeStatus = ALLOWED_STATUSES.has(status) ? status : "SUCCESS"
  const ip = req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "unknown"
  const userAgent = (req.headers.get("user-agent") || "").slice(0, 500)
  const now = new Date().toISOString()

  const { data, error } = await supabase
    .from("audit_logs")
    .insert({
      id: crypto.randomUUID(),
      user_id: user.id,
      user_email: user.email || null,
      action: action.trim().slice(0, 100),
      resource_type: resourceType.trim().slice(0, 100),
      resource_id: resourceId ? String(resourceId).slice(0, 128) : null,
      ip_address: ip.split(",")[0].trim().slice(0, 64),
      user_agent: userAgent,
      status: safeStatus,
      details_json: details && typeof details === "object" ? details : {},
      created_at: now,
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}
