import { redirect } from "next/navigation"
import Link from "next/link"
import { createClient } from "@/lib/supabase/server"
import { Button } from "@/components/ui/button"
import { AssetLibraryClient } from "@/components/assets/AssetLibraryClient"
import { ProjectTabNav } from "@/components/projects/ProjectTabNav"
import { ArrowLeft } from "lucide-react"

export default async function AssetsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login")

  const { data: userData } = await supabase.from("users").select("role").eq("supabase_id", user.id).single()
  const role = userData?.role || "CLIENT"

  const { data: project } = await supabase.from("projects").select("id, name, service_type").eq("id", id).single()
  if (!project) redirect("/dashboard/projects")

  const { data: assets } = await supabase
    .from("assets")
    .select("*")
    .eq("project_id", id)
    .order("created_at", { ascending: false })

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link href="/dashboard/projects">
          <Button variant="ghost" size="sm"><ArrowLeft className="h-4 w-4" /></Button>
        </Link>
        <div>
          <h1 className="text-xl font-bold">{project.name}</h1>
          <p className="text-xs text-muted-foreground">{String(project.service_type).replace(/_/g, " ")} · Asset Library</p>
        </div>
      </div>

      <ProjectTabNav projectId={id} />

      <AssetLibraryClient
        projectId={id}
        initialAssets={assets ?? []}
        role={role}
      />
    </div>
  )
}
