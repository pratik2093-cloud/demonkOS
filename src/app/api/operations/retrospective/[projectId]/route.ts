import { NextResponse } from "next/server"
import { getProjectRetrospective, saveProjectRetrospective } from "@/lib/operations_store"
import { requireAuth } from "@/lib/auth"

export async function GET(
  request: Request,
  { params }: { params: Promise<{ projectId: string }> }
) {
  const auth = await requireAuth()
  if (!auth.ok) return auth.response
  try {
    const { projectId } = await params
    const retro = getProjectRetrospective(projectId)
    return NextResponse.json(retro || null)
  } catch (error) {
    console.error("GET Retrospective error:", error)
    return NextResponse.json({ error: "Failed to fetch retrospective" }, { status: 500 })
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ projectId: string }> }
) {
  const auth = await requireAuth()
  if (!auth.ok) return auth.response
  try {
    const { projectId } = await params
    const body = await request.json()

    const saved = saveProjectRetrospective({
      project_id: projectId,
      planned_hours: Number(body.planned_hours || 0),
      actual_hours: Number(body.actual_hours || 0),
      planned_weeks: Number(body.planned_weeks || 0),
      actual_weeks: Number(body.actual_weeks || 0),
      planned_deliverables: Number(body.planned_deliverables || 0),
      actual_deliverables: Number(body.actual_deliverables || 0),
      included_revisions: Number(body.included_revisions || 0),
      used_revisions: Number(body.used_revisions || 0),
      expected_margin_pct: Number(body.expected_margin_pct || 0),
      actual_margin_pct: Number(body.actual_margin_pct || 0),
      what_went_well: body.what_went_well || "",
      what_went_wrong: body.what_went_wrong || "",
      changes_needed: body.changes_needed || "",
      key_lessons: body.key_lessons || "",
      submitted_by: body.submitted_by || "Director",
    })

    return NextResponse.json(saved, { status: 201 })
  } catch (error) {
    console.error("POST Retrospective error:", error)
    return NextResponse.json({ error: "Failed to save retrospective" }, { status: 500 })
  }
}
