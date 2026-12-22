import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"

type Params = Promise<{ id: string }>

export async function POST(req: NextRequest, { params }: { params: Params }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  // Only DIRECTOR can lock pricing
  const { data: userData } = await supabase.from("users").select("role, id").eq("supabase_id", user.id).single()
  if (userData?.role !== "DIRECTOR") {
    return NextResponse.json({ error: "Only Directors can lock pricing" }, { status: 403 })
  }

  const body = await req.json().catch(() => ({}))
  const { changeNote } = body

  const admin = await createAdminClient()

  // Get current project + stages for snapshot
  const { data: project } = await supabase
    .from("projects")
    .select("*, project_stages(*)")
    .eq("id", id)
    .single()

  if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 })
  if (project.pricing_locked) return NextResponse.json({ error: "Pricing already locked" }, { status: 400 })

  // Get version count
  const { count: versionCount } = await supabase
    .from("pricing_versions")
    .select("*", { count: "exact", head: true })
    .eq("project_id", id)

  const versionNumber = (versionCount ?? 0) + 1

  // Save version snapshot
  const { error: versionErr } = await admin.from("pricing_versions").insert({
    project_id: id,
    version_number: versionNumber,
    snapshot_json: project,
    changed_by_id: userData.id,
    change_note: changeNote ?? `Version ${versionNumber} — locked`,
    is_locked: true,
  })

  if (versionErr) return NextResponse.json({ error: "Internal server error" }, { status: 500 })

  // Lock the project
  const { error: lockErr } = await supabase
    .from("projects")
    .update({ pricing_locked: true, updated_at: new Date().toISOString() })
    .eq("id", id)

  if (lockErr) return NextResponse.json({ error: "Internal server error" }, { status: 500 })

  return NextResponse.json({ success: true, versionNumber })
}
