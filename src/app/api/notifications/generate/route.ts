import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function POST(_req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const now = new Date()
  const todayStr = now.toISOString().split("T")[0]
  const threeDaysLater = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]

  const newNotifications: Array<{
    id: string
    user_id: string
    type: string
    title: string
    body: string
    link: string
    is_read: boolean
    created_at: string
  }> = []

  // 1. Check for overdue tasks
  const { data: overdueTasks } = await supabase
    .from("tasks")
    .select("id, name, due_date, project_id, assigned_to, projects(name)")
    .neq("status", "DONE")
    .lt("due_date", todayStr)
    .not("due_date", "is", null)
    .limit(10)

  if (overdueTasks?.length) {
    for (const t of overdueTasks) {
      newNotifications.push({
        id: crypto.randomUUID(),
        user_id: t.assigned_to || user.id,
        type: "TASK_OVERDUE",
        title: `Overdue Task: ${t.name}`,
        body: `Due date (${t.due_date}) passed on project ${(t.projects as any)?.name ?? "Unknown"}`,
        link: `/dashboard/projects/${t.project_id}/tasks`,
        is_read: false,
        created_at: now.toISOString(),
      })
    }
  }

  // 2. Check for invoices due soon or overdue
  const { data: invoicesDue } = await supabase
    .from("invoices")
    .select("id, invoice_number, milestone_name, due_date, project_id, amount, status, projects(name)")
    .neq("status", "PAID")
    .lte("due_date", threeDaysLater)
    .not("due_date", "is", null)
    .limit(10)

  if (invoicesDue?.length) {
    for (const inv of invoicesDue) {
      const isPast = inv.due_date && inv.due_date < todayStr
      newNotifications.push({
        id: crypto.randomUUID(),
        user_id: user.id,
        type: "INVOICE_DUE",
        title: isPast ? `Overdue Invoice: ${inv.milestone_name}` : `Invoice Due Soon: ${inv.milestone_name}`,
        body: `₹${Number(inv.amount).toLocaleString('en-IN')} on ${(inv.projects as any)?.name ?? "Project"} due ${inv.due_date}`,
        link: `/dashboard/projects/${inv.project_id}/invoicing`,
        is_read: false,
        created_at: now.toISOString(),
      })
    }
  }

  // 3. Check for stage budget burn (>80% hours logged vs stage estimate)
  const { data: stages } = await supabase
    .from("project_stages")
    .select("id, stage_name, hrs_per_person, num_people, project_id, projects(name)")
    .limit(20)

  if (stages?.length) {
    for (const st of stages) {
      const estimated = (st.hrs_per_person || 0) * (st.num_people || 1)
      if (estimated > 0) {
        const { data: timelogs } = await supabase
          .from("timelogs")
          .select("hours_logged")
          .eq("stage_id", st.id)

        const logged = (timelogs ?? []).reduce((s, t) => s + Number(t.hours_logged || 0), 0)
        if (logged >= estimated * 0.8 && logged > 0) {
          newNotifications.push({
            id: crypto.randomUUID(),
            user_id: user.id,
            type: "BUDGET_WARNING",
            title: `Stage Budget Alert: ${st.stage_name}`,
            body: `${logged.toFixed(1)} hrs logged of ${estimated} hrs allocated (${Math.round((logged / estimated) * 100)}%) on ${(st.projects as any)?.name ?? "Project"}`,
            link: `/dashboard/projects/${st.project_id}/tasks`,
            is_read: false,
            created_at: now.toISOString(),
          })
        }
      }
    }
  }

  // Upsert/Insert new notifications avoiding duplicates
  if (newNotifications.length) {
    await supabase.from("notifications").insert(newNotifications)
  }

  return NextResponse.json({ generated: newNotifications.length, notifications: newNotifications })
}
