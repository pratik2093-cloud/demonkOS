import { NextResponse } from "next/server"
import { getProjectDecisions, createProjectDecision } from "@/lib/operations_store"
import { requireAuth } from "@/lib/auth"

export async function GET(request: Request) {
  const auth = await requireAuth()
  if (!auth.ok) return auth.response
  try {
    const { searchParams } = new URL(request.url)
    const projectId = searchParams.get("projectId") || undefined
    const items = getProjectDecisions(projectId)
    return NextResponse.json(items)
  } catch (error) {
    console.error("GET Project Decisions error:", error)
    return NextResponse.json({ error: "Failed to fetch decisions" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  const auth = await requireAuth()
  if (!auth.ok) return auth.response
  try {
    const body = await request.json()
    if (!body.project_id || !body.title) {
      return NextResponse.json({ error: "Project ID and title are required" }, { status: 400 })
    }

    const created = createProjectDecision({
      project_id: body.project_id,
      title: body.title,
      description: body.description || "",
      decision_date: body.decision_date || new Date().toISOString().split("T")[0],
      decision_owner: body.decision_owner || "Director",
      participants: body.participants || ["Director", "PM"],
      impact: body.impact || "",
      related_task_id: body.related_task_id || null,
      attachments: body.attachments || [],
    })

    return NextResponse.json(created, { status: 201 })
  } catch (error) {
    console.error("POST Project Decision error:", error)
    return NextResponse.json({ error: "Failed to record decision" }, { status: 500 })
  }
}
