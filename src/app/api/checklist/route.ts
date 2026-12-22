import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const projectId = new URL(req.url).searchParams.get("projectId")
  let query = supabase.from("process_checklists").select("*").order("sort_order").order("created_at")
  if (projectId) query = query.eq("project_id", projectId)

  const { data, error } = await query
  if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await req.json()
  const { projectId, phaseName, checklistItem, sortOrder } = body
  if (!projectId || !phaseName || !checklistItem) {
    return NextResponse.json({ error: "projectId, phaseName and checklistItem required" }, { status: 400 })
  }

  const { data, error } = await supabase.from("process_checklists").insert({
    project_id: projectId,
    phase_name: phaseName,
    checklist_item: checklistItem,
    is_done: false,
    sort_order: sortOrder ?? 0,
  }).select().single()

  if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}
