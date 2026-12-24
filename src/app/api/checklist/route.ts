import { NextRequest, NextResponse } from "next/server"
import { requireAuth, isUuid } from "@/lib/auth"

export async function GET(req: NextRequest) {
  const auth = await requireAuth()
  if (!auth.ok) return auth.response
  const { supabase } = auth.ctx

  const projectId = new URL(req.url).searchParams.get("projectId")
  if (projectId && !isUuid(projectId)) {
    return NextResponse.json({ error: "Invalid projectId" }, { status: 400 })
  }
  let query = supabase.from("process_checklists").select("*").order("sort_order").order("created_at")
  if (projectId) query = query.eq("project_id", projectId)

  const { data, error } = await query
  if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth()
  if (!auth.ok) return auth.response
  const { supabase } = auth.ctx

  const body = await req.json()
  const { projectId, phaseName, checklistItem, sortOrder } = body
  if (!projectId || !isUuid(projectId) || !phaseName || !checklistItem) {
    return NextResponse.json({ error: "Valid projectId, phaseName and checklistItem required" }, { status: 400 })
  }

  const { data, error } = await supabase.from("process_checklists").insert({
    project_id: projectId,
    phase_name: String(phaseName).trim().slice(0, 120),
    checklist_item: String(checklistItem).trim().slice(0, 500),
    is_done: false,
    sort_order: Number.isFinite(Number(sortOrder)) ? Number(sortOrder) : 0,
  }).select().single()

  if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}
