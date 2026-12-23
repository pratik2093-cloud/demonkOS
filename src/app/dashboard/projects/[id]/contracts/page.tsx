import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { ProjectTabNav } from "@/components/projects/ProjectTabNav"
import { ContractManagerClient } from "@/components/contracts/ContractManagerClient"

export default async function ProjectContractsPage(
  props: { params: Promise<{ id: string }> }
) {
  const params = await props.params
  const { id } = params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login")

  const { data: userData } = await supabase.from("users").select("role").eq("supabase_id", user.id).single()
  const role = userData?.role ?? "DESIGNER"
  if (!["DIRECTOR", "PM"].includes(role)) {
    redirect("/dashboard")
  }

  const [
    { data: project },
    { data: contracts },
  ] = await Promise.all([
    supabase.from("projects").select("id, name, client_id, quoted_price, status").eq("id", id).single(),
    supabase.from("contracts").select("*").eq("project_id", id).order("created_at", { ascending: false }),
  ])

  if (!project) redirect("/dashboard/projects")

  return (
    <div className="space-y-4">
      <ProjectTabNav projectId={id} />
      <ContractManagerClient
        projectId={id}
        projectName={project.name}
        quotedPrice={Number(project.quoted_price || 0)}
        clientId={project.client_id}
        initialContracts={contracts ?? []}
        role={role}
      />
    </div>
  )
}
