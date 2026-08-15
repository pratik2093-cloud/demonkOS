import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { BriefFormClient } from "@/components/briefs/BriefFormClient"

export default async function NewBriefPage({ searchParams }: { searchParams: Promise<{ projectId?: string }> }) {
  const { projectId } = await searchParams
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login")

  const [{ data: projects }, { data: clients }] = await Promise.all([
    supabase.from("projects").select("id, name, service_type, quoted_price, client_id").order("created_at", { ascending: false }),
    supabase.from("clients").select("id, name, contact_person, email, phone, location, gst_number").order("name"),
  ])

  // If projectId given, pre-load existing brief
  let existingBrief = null
  if (projectId) {
    const { data } = await supabase.from("briefs").select("*").eq("project_id", projectId).single()
    existingBrief = data
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Brief Maker</h1>
        <p className="text-muted-foreground text-sm mt-0.5">6-section project intake document</p>
      </div>
      <BriefFormClient
        projects={projects ?? []}
        clients={clients ?? []}
        initialProjectId={projectId ?? null}
        existingBrief={existingBrief}
      />
    </div>
  )
}
