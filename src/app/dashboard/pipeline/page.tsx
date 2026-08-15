import { redirect } from "next/navigation"
import Link from "next/link"
import { createClient } from "@/lib/supabase/server"
import { KanbanBoardClient } from "@/components/pipeline/KanbanBoardClient"
import { TaskKanbanClient, StudioTask } from "@/components/pipeline/TaskKanbanClient"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { BarChart2, FolderKanban, ListTodo } from "lucide-react"

export default async function PipelinePage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>
}) {
  const { view } = await searchParams
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login")

  const { data: userData } = await supabase.from("users").select("role, id").eq("supabase_id", user.id).single()

  const [
    { data: projects },
    { data: clients },
    { data: tasksData },
    { data: timelogs },
    { data: stages },
    { data: subtasks },
  ] = await Promise.all([
    supabase
      .from("projects")
      .select("id, name, service_type, status, quoted_price, floor_price, start_date, end_date, client_id")
      .order("created_at", { ascending: false }),
    supabase.from("clients").select("id, name"),
    supabase
      .from("tasks")
      .select("id, project_id, stage_id, name, description, status, priority, estimated_hours, sort_order, projects(id, name, service_type), project_stages(stage_name)")
      .order("sort_order"),
    supabase.from("timelogs").select("project_id, hours_logged"),
    supabase.from("project_stages").select("id, stage_name"),
    supabase.from("subtasks").select("id, task_id, name, is_done"),
  ])

  // Attach subtasks to tasks
  const enrichedTasks: StudioTask[] = (tasksData || []).map((t: any) => ({
    ...t,
    subtasks: (subtasks || []).filter((st: any) => st.task_id === t.id),
  }))

  const activeTab = view === "tasks" ? "tasks" : "projects"

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Studio Pipeline &amp; Task Kanban</h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            Manage project delivery stages and track task execution across the studio
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/dashboard/pipeline/resources">
            <Button variant="outline" size="sm">
              <BarChart2 className="h-3.5 w-3.5 mr-1.5" />
              Resource Load
            </Button>
          </Link>
        </div>
      </div>

      <Tabs defaultValue={activeTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="projects" className="flex items-center gap-1.5">
            <FolderKanban className="h-4 w-4" />
            Project Pipeline (8 Stages)
          </TabsTrigger>
          <TabsTrigger value="tasks" className="flex items-center gap-1.5">
            <ListTodo className="h-4 w-4 text-primary" />
            Studio Tasks Kanban ({enrichedTasks.length})
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: Projects Pipeline */}
        <TabsContent value="projects">
          <KanbanBoardClient
            initialProjects={projects ?? []}
            clients={clients ?? []}
            tasks={tasksData ?? []}
            timelogs={timelogs ?? []}
            role={userData?.role ?? "DESIGNER"}
            currentUserId={userData?.id ?? ""}
          />
        </TabsContent>

        {/* TAB 2: Studio Tasks Kanban */}
        <TabsContent value="tasks">
          <TaskKanbanClient
            initialTasks={enrichedTasks}
            projects={(projects ?? []).map(p => ({ id: p.id, name: p.name }))}
            role={userData?.role ?? "DESIGNER"}
          />
        </TabsContent>
      </Tabs>
    </div>
  )
}
