import { NextRequest, NextResponse } from "next/server"
import { requireAuth, requireRole, isUuid } from "@/lib/auth"

export async function GET(
  _req: NextRequest,
  props: { params: Promise<{ projectId: string }> }
) {
  const auth = await requireAuth()
  if (!auth.ok) return auth.response
  const { supabase } = auth.ctx
  const { projectId } = await props.params
  if (!isUuid(projectId)) return NextResponse.json({ error: "Invalid project ID" }, { status: 400 })

  const [
    { data: project, error: pErr },
    { data: months, error: mErr },
    { data: timelogs, error: tErr },
  ] = await Promise.all([
    supabase.from("projects").select("id, name, project_type, quoted_price, status").eq("id", projectId).single(),
    supabase.from("retainer_months").select("*").eq("project_id", projectId).order("month", { ascending: false }),
    supabase.from("timelogs").select("hours_logged, log_date, created_at").eq("project_id", projectId),
  ])

  if (pErr) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  if (mErr) return NextResponse.json({ error: "Internal server error" }, { status: 500 })

  // Calculate actual hours used per month from timelogs
  const loggedByMonth: Record<string, number> = {}
  for (const t of timelogs ?? []) {
    const d = t.log_date || (t.created_at ? t.created_at.split("T")[0] : null)
    if (d) {
      const ym = d.slice(0, 7) // 'YYYY-MM'
      loggedByMonth[ym] = (loggedByMonth[ym] || 0) + Number(t.hours_logged || 0)
    }
  }

  const enrichedMonths = (months ?? []).map((m: any) => ({
    ...m,
    actual_logged_hours: loggedByMonth[m.month] ?? Number(m.hours_used ?? 0),
  }))

  return NextResponse.json({
    project,
    months: enrichedMonths,
  })
}

export async function POST(
  req: NextRequest,
  props: { params: Promise<{ projectId: string }> }
) {
  const auth = await requireRole(["DIRECTOR", "PM"])
  if (!auth.ok) return auth.response
  const { supabase } = auth.ctx
  const { projectId } = await props.params
  if (!isUuid(projectId)) return NextResponse.json({ error: "Invalid project ID" }, { status: 400 })

  const body = await req.json()
  const { month, hoursAllocated, rolloverHours, invoiced, notes, projectType } = body

  // Update project type if requested
  if (projectType) {
    await supabase
      .from("projects")
      .update({ project_type: projectType, updated_at: new Date().toISOString() })
      .eq("id", projectId)
  }

  if (!month) {
    return NextResponse.json({ success: true, message: "Project type updated" })
  }

  const now = new Date().toISOString()

  // Check if month record already exists
  const { data: existing } = await supabase
    .from("retainer_months")
    .select("*")
    .eq("project_id", projectId)
    .eq("month", month)
    .maybeSingle()

  if (existing) {
    const { data, error } = await supabase
      .from("retainer_months")
      .update({
        hours_allocated: hoursAllocated !== undefined ? Number(hoursAllocated) : existing.hours_allocated,
        rollover_hours: rolloverHours !== undefined ? Number(rolloverHours) : existing.rollover_hours,
        invoiced: invoiced !== undefined ? invoiced : existing.invoiced,
        notes: notes !== undefined ? notes : existing.notes,
        updated_at: now,
      })
      .eq("id", existing.id)
      .select()
      .single()

    if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
    return NextResponse.json(data)
  } else {
    const { data, error } = await supabase
      .from("retainer_months")
      .insert({
        id: crypto.randomUUID(),
        project_id: projectId,
        month,
        hours_allocated: Number(hoursAllocated || 0),
        hours_used: 0,
        rollover_hours: Number(rolloverHours || 0),
        invoiced: invoiced || false,
        notes: notes || null,
        created_at: now,
        updated_at: now,
      })
      .select()
      .single()

    if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
    return NextResponse.json(data, { status: 201 })
  }
}
