import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { ProjectTabNav } from "@/components/projects/ProjectTabNav"
import { KarmaChecklistClient } from "@/components/pipeline/KarmaChecklistClient"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ArrowLeft } from "lucide-react"

export default async function KarmaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login")

  const { data: userData } = await supabase.from("users").select("role, id").eq("supabase_id", user.id).single()

  const [{ data: project }, { data: checklist }, { data: tasks }] = await Promise.all([
    supabase.from("projects").select("id, name, service_type").eq("id", id).single(),
    supabase.from("process_checklists").select("*").eq("project_id", id).order("sort_order").order("created_at"),
    supabase.from("tasks").select("id, name, status").eq("project_id", id).order("created_at"),
  ])

  if (!project) redirect("/dashboard/projects")

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/projects">
          <Button variant="ghost" size="sm"><ArrowLeft className="h-4 w-4" /></Button>
        </Link>
        <div>
          <h1 className="text-xl font-bold">{project.name}</h1>
          <p className="text-xs text-muted-foreground">Karma Delivery Process</p>
        </div>
      </div>

      <ProjectTabNav projectId={id} />

      <KarmaChecklistClient
        projectId={id}
        initialChecklist={checklist ?? []}
        tasks={tasks ?? []}
        role={userData?.role ?? "DESIGNER"}
      />
    </div>
  )
}
