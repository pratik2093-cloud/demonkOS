import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { ProjectTabNav } from "@/components/projects/ProjectTabNav"
import { ClientReviewPanel } from "@/components/share/ClientReviewPanel"

export default async function ProjectFeedbackPage(
  props: { params: Promise<{ id: string }> }
) {
  const params = await props.params
  const { id } = params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login")

  const [
    { data: project },
    { data: reviews },
    { data: shareToken },
  ] = await Promise.all([
    supabase.from("projects").select("id, name, status").eq("id", id).single(),
    supabase.from("client_reviews").select("*").eq("project_id", id).order("created_at", { ascending: false }),
    supabase.from("client_share_tokens").select("token").eq("project_id", id).maybeSingle(),
  ])

  if (!project) redirect("/dashboard/projects")

  return (
    <div className="space-y-4">
      <ProjectTabNav projectId={id} />
      <div className="p-6 rounded-xl border border-border/50 glass">
        <ClientReviewPanel
          projectId={id}
          shareToken={shareToken?.token || "direct"}
          initialReviews={reviews ?? []}
          isStudioView={true}
        />
      </div>
    </div>
  )
}
