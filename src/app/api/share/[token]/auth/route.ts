import { NextRequest, NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/admin"
import {
  generateClientCredentials,
  verifyClientCredentials,
  createPortalSessionToken,
  PORTAL_COOKIE_NAME,
} from "@/lib/client_portal_security"
import { isSafeToken } from "@/lib/auth"
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/rate_limit"

export async function POST(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  try {
    const { token } = await params
    if (!isSafeToken(token)) {
      return NextResponse.json({ error: "Invalid portal link" }, { status: 400 })
    }

    const ip = getClientIp(req)
    const rl = checkRateLimit(`portal-auth:${ip}:${token}`, 10, 15 * 60 * 1000)
    if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec)

    const body = await req.json()
    const { clientId, accessCode } = body

    if (!clientId || !accessCode) {
      return NextResponse.json({ error: "Client ID and Password are required" }, { status: 400 })
    }

    const admin = await createAdminClient()

    const { data: shareToken, error: tokenError } = await admin
      .from("client_share_tokens")
      .select("id, project_id, is_active, project:projects(id, name, client:clients(id, name))")
      .eq("token", token)
      .eq("is_active", true)
      .maybeSingle()

    if (tokenError || !shareToken) {
      return NextResponse.json({ error: "Invalid or expired portal link" }, { status: 404 })
    }

    const projectData = Array.isArray(shareToken.project) ? shareToken.project[0] : shareToken.project
    const projectId = shareToken.project_id
    const clientData = Array.isArray(projectData?.client)
      ? projectData?.client[0]
      : projectData?.client

    const isValid = verifyClientCredentials(projectId, String(clientId), String(accessCode), clientData?.id)

    if (!isValid) {
      return NextResponse.json(
        { error: "Invalid Client ID or Password. Please check credentials provided by your studio team." },
        { status: 401 }
      )
    }

    const credentials = generateClientCredentials(projectId, clientData?.id)
    const sessionValue = createPortalSessionToken(token, projectId)

    const response = NextResponse.json({
      success: true,
      credentials: {
        clientId: credentials.clientId,
        projectName: projectData?.name,
        clientName: clientData?.name,
      },
    })

    response.cookies.set(PORTAL_COOKIE_NAME, sessionValue, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24,
    })

    return response
  } catch (err) {
    console.error("Error authenticating client portal:", err)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function DELETE() {
  const response = NextResponse.json({ success: true })
  response.cookies.set(PORTAL_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  })
  return response
}
