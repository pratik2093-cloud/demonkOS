import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { InvoicesListClient } from "@/components/invoices/InvoicesListClient"

export default async function InvoicesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login")

  const { data: userData } = await supabase.from("users").select("role").eq("supabase_id", user.id).single()
  if (!["DIRECTOR", "PM"].includes(userData?.role ?? "")) {
    redirect("/dashboard")
  }

  const { data: invoices } = await supabase
    .from("invoices")
    .select("*, projects(id, name, clients(name))")
    .order("created_at", { ascending: false })

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Invoices</h1>
          <p className="text-muted-foreground text-sm mt-0.5">Track payments across all projects</p>
        </div>
      </div>
      <InvoicesListClient
        invoices={invoices ?? []}
        role={userData?.role ?? "DESIGNER"}
      />
    </div>
  )
}
