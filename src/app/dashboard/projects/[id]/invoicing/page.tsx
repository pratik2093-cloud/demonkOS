import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { ProjectTabNav } from "@/components/projects/ProjectTabNav"
import { InvoicingClient } from "@/components/invoices/InvoicingClient"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ArrowLeft } from "lucide-react"

export default async function InvoicingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login")

  const { data: userData } = await supabase.from("users").select("role").eq("supabase_id", user.id).single()
  const role = userData?.role ?? "DESIGNER"

  const [{ data: project }, { data: invoices }] = await Promise.all([
    supabase
      .from("projects")
      .select("id, name, service_type, quoted_price, clients(name, gst_number, location)")
      .eq("id", id)
      .single(),
    supabase
      .from("invoices")
      .select("*")
      .eq("project_id", id)
      .order("created_at"),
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
          <p className="text-xs text-muted-foreground">Invoicing & Payments</p>
        </div>
      </div>

      <ProjectTabNav projectId={id} />

      <InvoicingClient
        projectId={id}
        quotedPrice={Number(project.quoted_price)}
        initialInvoices={invoices ?? []}
        client={(project.clients as any) ?? null}
        role={role}
      />
    </div>
  )
}
