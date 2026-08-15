import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { ProjectTabNav } from "@/components/projects/ProjectTabNav"
import { RetainerTracker } from "@/components/retainer/RetainerTracker"

export default async function ProjectRetainerPage(
  props: { params: Promise<{ id: string }> }
) {
  const params = await props.params
  const { id } = params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login")

  const [
    { data: userData },
    { data: project },
    { data: months },
    { data: timelogs },
  ] = await Promise.all([
    supabase.from("users").select("role").eq("supabase_id", user.id).single(),
    supabase.from("projects").select("id, name, project_type, quoted_price, status").eq("id", id).single(),
    supabase.from("retainer_months").select("*").eq("project_id", id).order("month", { ascending: false }),
    supabase.from("timelogs").select("hours_logged, log_date, created_at").eq("project_id", id),
  ])

  if (!project) redirect("/dashboard/projects")

  // Calculate actual hours used per month
  const loggedByMonth: Record<string, number> = {}
  for (const t of timelogs ?? []) {
    const d = t.log_date || (t.created_at ? t.created_at.split("T")[0] : null)
    if (d) {
      const ym = d.slice(0, 7)
      loggedByMonth[ym] = (loggedByMonth[ym] || 0) + Number(t.hours_logged || 0)
    }
  }

  const enrichedMonths = (months ?? []).map((m: any) => ({
    ...m,
    actual_logged_hours: loggedByMonth[m.month] ?? Number(m.hours_used ?? 0),
  }))

  const role = userData?.role ?? "DESIGNER"

  return (
    <div className="space-y-4">
      <ProjectTabNav projectId={id} />
      <RetainerTracker
        projectId={id}
        project={project}
        initialMonths={enrichedMonths}
        role={role}
      />
    </div>
  )
}
