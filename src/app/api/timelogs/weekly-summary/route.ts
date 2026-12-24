import { NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/auth"

// GET /api/timelogs/weekly-summary?userId=&week=2026-07-14
export async function GET(req: NextRequest) {
  const auth = await requireAuth()
  if (!auth.ok) return auth.response
  const { supabase, user, appUserId, role } = auth.ctx

  const { searchParams } = new URL(req.url)
  const targetUserId = searchParams.get("userId")
  const week         = searchParams.get("week") // ISO date of Monday of the week

  if (!targetUserId || !week) {
    return NextResponse.json({ error: "userId and week required" }, { status: 400 })
  }

  const isSelf = targetUserId === appUserId || targetUserId === user.id
  if (!isSelf && !["DIRECTOR", "PM"].includes(role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  // week is a Monday — compute Sunday
  const weekStart = new Date(week)
  const weekEnd   = new Date(weekStart)
  weekEnd.setDate(weekStart.getDate() + 6)
  const dateFrom = weekStart.toISOString().split("T")[0]
  const dateTo   = weekEnd.toISOString().split("T")[0]

  const { data: logs } = await supabase
    .from("timelogs")
    .select("hours_logged, is_billable, project_id, tasks(name)")
    .eq("user_id", targetUserId)
    .gte("date", dateFrom)
    .lte("date", dateTo)

  const totalLogged   = (logs ?? []).reduce((s, l) => s + Number(l.hours_logged), 0)
  const billableHours = (logs ?? []).filter(l => l.is_billable).reduce((s, l) => s + Number(l.hours_logged), 0)
  const projectsTouched = new Set((logs ?? []).map(l => l.project_id)).size
  const efficiencyScore = totalLogged > 0 ? Math.round((billableHours / totalLogged) * 100) : 0

  return NextResponse.json({
    userId: targetUserId,
    week: dateFrom,
    totalLogged,
    billableHours,
    nonBillableHours: totalLogged - billableHours,
    billablePct: totalLogged > 0 ? Math.round((billableHours / totalLogged) * 100) : 0,
    projectsTouched,
    efficiencyScore,
    entries: logs ?? [],
  })
}
