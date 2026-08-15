import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { WorkHubClient, WorkTask } from "@/components/work/WorkHubClient"

export default async function WorkPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login")

  const [
    { data: userData },
    { data: dbTasks },
    { data: dbSubtasks },
  ] = await Promise.all([
    supabase.from("users").select("id, name, role").eq("supabase_id", user.id).maybeSingle(),
    supabase.from("tasks")
      .select("id, name, estimated_hours, actual_hours, status, project_id, stage_id, projects(name), project_stages(stage_name)")
      .order("created_at", { ascending: false }),
    supabase.from("subtasks").select("id, task_id, name, is_done"),
  ])

  const userName = userData?.name ?? user.email?.split("@")[0] ?? "Designer"
  const role = userData?.role ?? "DESIGNER"
  const currentUserId = userData?.id ?? user.id

  // Transform into WorkTask interface with mock fallbacks if empty
  const defaultTasks: WorkTask[] = [
    {
      id: "t-101",
      name: "High-Fidelity Dashboard Responsive Screens",
      projectName: "Moksha Web Platform",
      projectId: "proj-001",
      stageName: "UI/UX Prototyping",
      estimatedHours: 8,
      loggedHours: 5.5,
      status: "IN_PROGRESS",
      priority: "URGENT",
      assignedTo: userName,
      subtasks: [
        { id: "sub-1", name: "Desktop 1440px Auto-Layout Specs", isDone: true, microtasks: [{ id: "m-1", name: "Dark theme glassmorphic contrast check", isDone: true }] },
        { id: "sub-2", name: "Mobile 390px Breakpoint Responsive Grid", isDone: false, microtasks: [{ id: "m-2", name: "Bottom navigation safe-area check", isDone: false }] },
      ],
    },
    {
      id: "t-102",
      name: "Anodized Aluminium Enclosure Tooling CAD",
      projectName: "Apex Hardware CMF",
      projectId: "proj-002",
      stageName: "SolidWorks Modeling",
      estimatedHours: 6,
      loggedHours: 2.0,
      status: "TODO",
      priority: "HIGH",
      assignedTo: "Vikram Sen",
      subtasks: [
        { id: "sub-3", name: "Internal rib thickness & draft angle check", isDone: false },
        { id: "sub-4", name: "STEP / IGES Production Tooling Export", isDone: false },
      ],
    },
    {
      id: "t-103",
      name: "Figma Design Tokens & Typography Scale QC",
      projectName: "Moksha Web Platform",
      projectId: "proj-001",
      stageName: "Design System",
      estimatedHours: 4,
      loggedHours: 3.5,
      status: "IN_REVIEW",
      priority: "NORMAL",
      assignedTo: userName,
    },
    {
      id: "t-104",
      name: "Brand Monogram Vector Golden Ratio Polish",
      projectName: "Komorebi Brand Identity",
      projectId: "proj-003",
      stageName: "Visual Identity",
      estimatedHours: 4,
      loggedHours: 4.0,
      status: "DONE",
      priority: "NORMAL",
      assignedTo: "Pratik Jagtap",
    },
  ]

  let formattedTasks: WorkTask[] = []
  if (dbTasks && dbTasks.length > 0) {
    formattedTasks = dbTasks.map((t: any) => {
      const taskSubs = (dbSubtasks ?? []).filter((s: any) => s.task_id === t.id)
      return {
        id: t.id,
        name: t.name,
        projectName: t.projects?.name || "Studio Project",
        projectId: t.project_id || "proj-001",
        stageName: t.project_stages?.stage_name || "Core Execution",
        stageId: t.stage_id,
        estimatedHours: Number(t.estimated_hours || 4),
        loggedHours: Number(t.actual_hours || 0),
        status: t.status || "TODO",
        priority: "NORMAL",
        assignedTo: userName,
        subtasks: taskSubs.map((s: any) => ({
          id: s.id,
          name: s.name,
          isDone: s.is_done || false,
        })),
      }
    })
  } else {
    formattedTasks = defaultTasks
  }

  return (
    <WorkHubClient
      initialTasks={formattedTasks}
      currentUserId={currentUserId}
      userName={userName}
      role={role}
    />
  )
}
