import { NextResponse } from "next/server"
import { getClientRequests, createClientRequest, updateClientRequest } from "@/lib/operations_store"

export async function GET(request: Request) {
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

    const created = createClientRequest({
      project_id: body.project_id,
      title: body.title,
      description: body.description,
      priority: body.priority || "MEDIUM",
      desired_date: body.desired_date || null,
      status: "NEW",
      reference_files: body.reference_files || [],
    })

    return NextResponse.json(created, { status: 201 })
  } catch (error) {
    console.error("POST Client Request error:", error)
    return NextResponse.json({ error: "Failed to submit client request" }, { status: 500 })
  }
}
