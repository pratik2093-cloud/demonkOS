import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { ProjectTabNav } from "@/components/projects/ProjectTabNav"
import { PurchaseOrderClient } from "@/components/procurement/PurchaseOrderClient"

export default async function ProjectProcurementPage(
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
    { data: purchaseOrders },
  ] = await Promise.all([
    supabase.from("projects").select("id, name, status, quoted_price").eq("id", id).single(),
    supabase.from("purchase_orders").select("*").eq("project_id", id).order("created_at", { ascending: false }),
  ])

  if (!project) redirect("/dashboard/projects")

  return (
    <div className="space-y-4">
      <ProjectTabNav projectId={id} />
      <PurchaseOrderClient
        projectId={id}
        projectName={project.name}
        initialPOs={purchaseOrders ?? []}
        role={role}
      />
    </div>
  )
}
