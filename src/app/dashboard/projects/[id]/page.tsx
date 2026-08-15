import { redirect, notFound } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { ProjectDetailMasterClient } from "@/components/projects/ProjectDetailMasterClient"

type Params = Promise<{ id: string }>

export default async function ProjectDetailPage({ params }: { params: Params }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login")

  const [
    { data: userData },
    { data: project },
    { data: stages },
    { data: tasks },
    { data: subtasks },
    { data: microtasks },
    { data: invoices },
    { data: expenses },
    { data: assets },
    { data: contracts },
    { data: reviews },
  ] = await Promise.all([
    supabase.from("users").select("id, role, name").eq("supabase_id", user.id).maybeSingle(),
    supabase.from("projects").select("*, clients(*)").eq("id", id).maybeSingle(),
    supabase.from("project_stages").select("*").eq("project_id", id).order("sort_order"),
    supabase.from("tasks").select("*").eq("project_id", id).order("created_at"),
    supabase.from("subtasks").select("*").eq("project_id", id),
    supabase.from("microtasks").select("*"),
    supabase.from("invoices").select("*").eq("project_id", id).order("created_at"),
    supabase.from("expenses").select("*").eq("project_id", id).order("expense_date", { ascending: false }),
    supabase.from("assets").select("*").eq("project_id", id).order("created_at", { ascending: false }),
    supabase.from("contracts").select("*").eq("project_id", id).order("created_at", { ascending: false }),
    supabase.from("client_reviews").select("*").eq("project_id", id).order("created_at", { ascending: false }),
  ])

  if (!project) {
    redirect("/dashboard/projects")
  }

  const currentRole = userData?.role ?? "DESIGNER"
  const currentUserId = userData?.id ?? user.id

  return (
    <ProjectDetailMasterClient
      project={project}
      client={project.clients}
      stages={stages ?? []}
      tasks={tasks ?? []}
      subtasks={subtasks ?? []}
      microtasks={microtasks ?? []}
      invoices={invoices ?? []}
      expenses={expenses ?? []}
      assets={assets ?? []}
      contracts={contracts ?? []}
      reviews={reviews ?? []}
      role={currentRole}
      currentUserId={currentUserId}
      initialTab="overview"
    />
  )
}
