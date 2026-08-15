import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { WorkHubClient, WorkTask } from "@/components/work/WorkHubClient"

export const dynamic = "force-dynamic"
export const revalidate = 0

export default async function WorkPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login")

  const [
    { data: userData },
    { data: dbTasks },
    { data: dbSubtasks },
    { data: dbMicrotasks },
    { data: dbProjects },
    { data: dbStages },
  ] = await Promise.all([
    supabase.from("users").select("id, name, role").eq("supabase_id", user.id).maybeSingle(),
    supabase.from("tasks")
      .select("id, name, description, estimated_hours, actual_hours, status, priority, project_id, stage_id, assigned_to, created_at, projects(id, name, service_type), project_stages(id, stage_name)")
      .order("created_at", { ascending: false }),
    supabase.from("subtasks").select("id, task_id, project_id, name, status, estimated_hours"),
    supabase.from("microtasks").select("id, subtask_id, task_id, name, is_done"),
    supabase.from("projects").select("id, name, status, service_type").order("name"),
    supabase.from("project_stages").select("id, project_id, stage_name, sort_order").order("sort_order"),
  ])

  const userName = userData?.name ?? user.email?.split("@")[0] ?? "Studio Member"
  const role = userData?.role ?? "DESIGNER"
  const currentUserId = userData?.id ?? user.id

  const projectsList = dbProjects ?? []

  let formattedTasks: WorkTask[] = []

  if (dbTasks && dbTasks.length > 0) {
    formattedTasks = dbTasks.map((t: any) => {
      const taskSubs = (dbSubtasks ?? []).filter((s: any) => s.task_id === t.id)
      const matchedProj = dbProjects?.find(p => p.id === t.project_id)
      const matchedStage = dbStages?.find(s => s.id === t.stage_id)

      const stageName = t.project_stages?.stage_name || matchedStage?.stage_name || "General Execution"
      const projectName = t.projects?.name || matchedProj?.name || "Studio Project"

      const isPreTask =
        stageName.toLowerCase().includes("pre-project") ||
        stageName.toLowerCase().includes("business development") ||
        stageName.startsWith("0.")

      return {
        id: t.id,
        name: t.name,
        description: t.description,
        projectName,
        projectId: t.project_id || matchedProj?.id || "",
        stageName,
        stageId: t.stage_id || undefined,
        estimatedHours: Number(t.estimated_hours || 4),
        loggedHours: Number(t.actual_hours || 0),
        status: (t.status || "TODO") as any,
        priority: (t.priority || "NORMAL") as any,
        assignedTo: t.assigned_to || userName,
        isPreTask,
        subtasks: taskSubs.map((s: any) => {
          const subMicros = (dbMicrotasks ?? []).filter((m: any) => m.subtask_id === s.id)
          return {
            id: s.id,
            name: s.name,
            isDone: s.status === "DONE",
            microtasks: subMicros.map((m: any) => ({
              id: m.id,
              name: m.name,
              isDone: !!m.is_done,
            })),
          }
        }),
      }
    })
  }

  return (
    <WorkHubClient
      initialTasks={formattedTasks}
      projects={projectsList}
      stages={dbStages ?? []}
      currentUserId={currentUserId}
      userName={userName}
      role={role}
    />
  )
}
