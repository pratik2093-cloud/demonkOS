import { NextResponse } from "next/server"
import { getProjectRisks, createProjectRisk, updateProjectRisk } from "@/lib/operations_store"

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const projectId = searchParams.get("projectId") || undefined
    const items = getProjectRisks(projectId)
    return NextResponse.json(items)
  } catch (error) {
    console.error("GET Project Risks error:", error)
    return NextResponse.json({ error: "Failed to fetch project risks" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    if (!body.project_id || !body.title) {
      return NextResponse.json({ error: "Project ID and title are required" }, { status: 400 })
    }

    const created = createProjectRisk({
      project_id: body.project_id,
      title: body.title,
      description: body.description || "",
      probability: body.probability || "MEDIUM",
      impact: body.impact || "HIGH",
      severity: body.severity || "MEDIUM",
      owner: body.owner || "PM",
      mitigation: body.mitigation || "",
      status: body.status || "OPEN",
      due_date: body.due_date || null,
    })

    return NextResponse.json(created, { status: 201 })
  } catch (error) {
    console.error("POST Project Risk error:", error)
    return NextResponse.json({ error: "Failed to create project risk" }, { status: 500 })
  }
}
