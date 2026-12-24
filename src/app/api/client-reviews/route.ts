import { NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"
import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { PORTAL_COOKIE_NAME, verifyPortalSessionToken } from "@/lib/client_portal_security"
import { isSafeToken } from "@/lib/auth"
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/rate_limit"

async function authorizeReviewAccess(token?: string | null, projectId?: string | null) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (user) return { ok: true as const, isStudio: true }

  const cookieStore = await cookies()
  const portalSession = verifyPortalSessionToken(
    cookieStore.get(PORTAL_COOKIE_NAME)?.value,
    token && isSafeToken(token) ? token : undefined
  )
  if (portalSession && (!projectId || portalSession.projectId === projectId)) {
    return { ok: true as const, isStudio: false, portalSession }
  }

  return { ok: false as const }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const token = searchParams.get("token")
  const projectId = searchParams.get("projectId")

  if (!token && !projectId) {
    return NextResponse.json({ error: "token or projectId required" }, { status: 400 })
  }

  const access = await authorizeReviewAccess(token, projectId)
  if (!access.ok) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const admin = await createAdminClient()
  let query = admin
    .from("client_reviews")
    .select("*")
    .order("created_at", { ascending: false })

  if (token) {
    query = query.eq("share_token", token)
  } else if (projectId) {
    query = query.eq("project_id", projectId)
  }

  const { data, error } = await query
  if (error) return NextResponse.json({ error: "Failed to load reviews" }, { status: 500 })
  return NextResponse.json(data ?? [])
}

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(`client-review:${getClientIp(req)}`, 30, 10 * 60 * 1000)
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec)

  const body = await req.json()
  const { projectId, shareToken, assetId, status, comment, coordX, coordY, reviewerName } = body

  if (!projectId || !comment?.trim() || !reviewerName?.trim()) {
    return NextResponse.json({ error: "projectId, comment and reviewerName required" }, { status: 400 })
  }

  const access = await authorizeReviewAccess(shareToken, projectId)
  if (!access.ok) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const ALLOWED_STATUSES = new Set(["PENDING", "APPROVED", "NEEDS_REVISION", "COMMENT"])
  const safeStatus = ALLOWED_STATUSES.has(status) ? status : "PENDING"

  const admin = await createAdminClient()
  const now = new Date().toISOString()

  let finalShareToken = access.isStudio
    ? (shareToken || "direct")
    : (access.portalSession?.token || "direct")
  if (access.isStudio && (!shareToken || shareToken === "direct")) {
    const { data: st } = await admin
      .from("client_share_tokens")
      .select("token")
      .eq("project_id", projectId)
      .eq("is_active", true)
      .maybeSingle()
    if (st?.token) finalShareToken = st.token
  }

  const { data, error } = await admin
    .from("client_reviews")
    .insert({
      id: crypto.randomUUID(),
      project_id: projectId,
      share_token: finalShareToken,
      asset_id: assetId || null,
      status: safeStatus,
      comment: String(comment).trim().slice(0, 4000),
      coord_x: coordX !== undefined ? Number(coordX) : null,
      coord_y: coordY !== undefined ? Number(coordY) : null,
      reviewer_name: String(reviewerName).trim().slice(0, 200),
      created_at: now,
      updated_at: now,
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })

  // Send an in-app notification to the studio team
  try {
    const { data: project } = await admin.from("projects").select("name").eq("id", projectId).maybeSingle()
    await admin.from("notifications").insert({
      id: crypto.randomUUID(),
      user_id: "all",
      type: "CLIENT_FEEDBACK",
      title: `Client Feedback: ${String(reviewerName).trim().slice(0, 80)} (${safeStatus})`,
      body: `"${String(comment).slice(0, 100)}" on ${project?.name ?? "Project"}`,
      link: `/dashboard/projects/${projectId}/feedback`,
      is_read: false,
      created_at: now,
    })
  } catch (nErr) {
    console.error("Failed to generate notification for client review", nErr)
  }

  return NextResponse.json(data, { status: 201 })
}
