import { redirect } from "next/navigation"
import Link from "next/link"
import { createClient } from "@/lib/supabase/server"
import { Button } from "@/components/ui/button"
import { TaskTreeClient } from "@/components/tasks/TaskTreeClient"
import { ProjectTabNav } from "@/components/projects/ProjectTabNav"
import { ArrowLeft } from "lucide-react"

export default async function TasksPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login")

  const { data: userData } = await supabase.from("users").select("role, id, name").eq("supabase_id", user.id).single()
  const role = userData?.role

  const [
    { data: project },
    { data: stages },
    { data: tasks },
    { data: subtasks },
    { data: microtasks },
    { data: timelogs },
    { data: members },
  ] = await Promise.all([
    supabase.from("projects").select("id, name, service_type").eq("id", id).single(),
    supabase.from("project_stages").select("id, stage_name, role_name, hrs_per_person, num_people, hourly_rate").eq("project_id", id).order("sort_order"),
    supabase.from("tasks").select("*").eq("project_id", id).order("created_at"),
    supabase.from("subtasks").select("*").eq("project_id", id).order("created_at"),
    supabase.from("microtasks").select("*").eq("project_id", id).order("created_at"),
    supabase.from("timelogs").select("task_id, sub_task_id, hours_logged").eq("project_id", id),
    supabase.from("users").select("id, name, role").order("name"),
  ])

  if (!project) redirect("/dashboard/projects")

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link href="/dashboard/projects">
          <Button variant="ghost" size="sm"><ArrowLeft className="h-4 w-4" /></Button>
        </Link>
        <div>
          <h1 className="text-xl font-bold">{project.name}</h1>
          <p className="text-xs text-muted-foreground">{String(project.service_type).replace(/_/g, " ")} · Task Hierarchy</p>
        </div>
      </div>

      <ProjectTabNav projectId={id} />

      <TaskTreeClient
        projectId={id}
        stages={stages ?? []}
        initialTasks={tasks ?? []}
        initialSubtasks={subtasks ?? []}
        initialMicrotasks={microtasks ?? []}
        timelogs={timelogs ?? []}
        members={members ?? []}
        role={role ?? "DIRECTOR"}
        currentUserId={userData?.id ?? ""}
      />
    </div>
  )
}
