import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import { getClientRequests, createClientRequest } from "@/lib/operations_store"
import { requireAuth } from "@/lib/auth"
import { PORTAL_COOKIE_NAME, verifyPortalSessionToken } from "@/lib/client_portal_security"

export async function GET(request: Request) {
  const auth = await requireAuth()
  if (!auth.ok) return auth.response
  try {
    const { searchParams } = new URL(request.url)
    const projectId = searchParams.get("projectId") || undefined
    const items = getClientRequests(projectId)
    return NextResponse.json(items)
  } catch (error) {
    console.error("GET Client Requests error:", error)
    return NextResponse.json({ error: "Failed to fetch client requests" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    if (!body.project_id || !body.title || !body.description) {
      return NextResponse.json({ error: "Project ID, title, and description are required" }, { status: 400 })
    }

    // Require either authenticated studio user OR valid portal session cookie for this project
    const auth = await requireAuth()
    if (!auth.ok) {
      const cookieStore = await cookies()
      const portalSession = verifyPortalSessionToken(cookieStore.get(PORTAL_COOKIE_NAME)?.value)
      if (!portalSession || portalSession.projectId !== body.project_id) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
      }
    }

    const created = createClientRequest({
      project_id: body.project_id,
      title: String(body.title).trim().slice(0, 200),
      description: String(body.description).trim().slice(0, 4000),
      priority: body.priority || "MEDIUM",
      desired_date: body.desired_date || null,
      status: "NEW",
      reference_files: Array.isArray(body.reference_files) ? body.reference_files : [],
    })

    return NextResponse.json(created, { status: 201 })
  } catch (error) {
    console.error("POST Client Request error:", error)
    return NextResponse.json({ error: "Failed to submit client request" }, { status: 500 })
  }
}
