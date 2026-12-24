import { NextResponse } from "next/server"
import { getChangeRequests, createChangeRequest } from "@/lib/operations_store"
import { requireAuth, requireRole } from "@/lib/auth"

export async function GET(request: Request) {
  const auth = await requireAuth()
  if (!auth.ok) return auth.response
  try {
    const { searchParams } = new URL(request.url)
    const projectId = searchParams.get("projectId") || undefined
    const items = getChangeRequests(projectId)
    return NextResponse.json(items)
  } catch (error) {
    console.error("GET Change Requests error:", error)
    return NextResponse.json({ error: "Failed to fetch change requests" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  const auth = await requireRole(["DIRECTOR", "PM"])
  if (!auth.ok) return auth.response
  try {
    const body = await request.json()
    if (!body.project_id || !body.title) {
      return NextResponse.json({ error: "Project ID and title are required" }, { status: 400 })
    }

    const created = createChangeRequest({
      project_id: body.project_id,
      title: body.title,
      description: body.description || "",
      reason: body.reason || "Scope expansion",
      requested_by: body.requested_by || "Client",
      date: body.date || new Date().toISOString().split("T")[0],
      additional_hours: Number(body.additional_hours || 0),
      additional_cost: Number(body.additional_cost || 0),
      timeline_impact_days: Number(body.timeline_impact_days || 0),
      status: body.status || "DRAFT",
      approved_by: body.approved_by || null,
      approved_date: body.approved_date || null,
      supporting_files: body.supporting_files || [],
    })

    return NextResponse.json(created, { status: 201 })
  } catch (error) {
    console.error("POST Change Request error:", error)
    return NextResponse.json({ error: "Failed to create change request" }, { status: 500 })
  }
}
