import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { ClientsGrid } from "@/components/clients/ClientsGrid"

export default async function ClientsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login")

  const { data: userData } = await supabase.from("users").select("role").eq("supabase_id", user.id).single()

  const { data: clients } = await supabase
    .from("clients")
    .select("*, projects(id, name, status, quoted_price, created_at)")
    .order("name")

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Clients</h1>
          <p className="text-muted-foreground text-sm mt-0.5">Relationship management · {clients?.length ?? 0} clients</p>
        </div>
      </div>
      <ClientsGrid
        initialClients={clients ?? []}
        role={userData?.role ?? "DIRECTOR"}
      />
    </div>
  )
}
