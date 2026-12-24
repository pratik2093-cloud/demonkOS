import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { requireRole, isUuid } from "@/lib/auth"

export async function GET(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const projectId = new URL(req.url).searchParams.get("projectId")
  if (projectId && !isUuid(projectId)) {
    return NextResponse.json({ error: "Invalid projectId" }, { status: 400 })
  }
  let query = supabase
    .from("briefs")
    .select("*, projects(name, service_type), clients(name, contact_person, email, phone)")
    .order("created_at", { ascending: false })
  if (projectId) query = query.eq("project_id", projectId)

  const { data, error } = await query
  if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(req: NextRequest) {
  const auth = await requireRole(["DIRECTOR", "PM"])
  if (!auth.ok) return auth.response
  const { supabase } = auth.ctx

  const body = await req.json()
  const { projectId, clientId, clientRequirementJson, scopeJson, pricingSnapshotJson, timelineJson, notesJson, leadStatus } = body

  if (!projectId || !clientId || !isUuid(projectId) || !isUuid(clientId)) {
    return NextResponse.json({ error: "Valid projectId and clientId required" }, { status: 400 })
  }

  // Upsert — one brief per project
  const { data: existing } = await supabase.from("briefs").select("id").eq("project_id", projectId).single()

  if (existing?.id) {
    const { error } = await supabase.from("briefs").update({
      client_requirement_json: clientRequirementJson ?? null,
      scope_json: scopeJson ?? null,
      pricing_snapshot_json: pricingSnapshotJson ?? null,
      timeline_json: timelineJson ?? null,
      notes_json: notesJson ?? null,
      lead_status: leadStatus ?? "WARM",
      updated_at: new Date().toISOString(),
    }).eq("id", existing.id)
    if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
    return NextResponse.json({ id: existing.id, updated: true })
  }

  const { data, error } = await supabase.from("briefs").insert({
    project_id: projectId,
    client_id: clientId,
    client_requirement_json: clientRequirementJson ?? null,
    scope_json: scopeJson ?? null,
    pricing_snapshot_json: pricingSnapshotJson ?? null,
    timeline_json: timelineJson ?? null,
    notes_json: notesJson ?? null,
    lead_status: leadStatus ?? "WARM",
  }).select().single()

  if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}
