import { Suspense } from "react"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { BdWorkflowClient } from "@/components/bd/BdWorkflowClient"
import { getMemoryDeals } from "@/lib/deals_store"

export default async function DealsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login")

  let deals = getMemoryDeals()
  let clients: any[] = []

  try {
    const [{ data: dbDeals }, { data: dbClients }] = await Promise.all([
      supabase
        .from("deals")
        .select("*, clients(name, contact_person, email, phone)")
        .order("created_at", { ascending: false }),
      supabase.from("clients").select("id, name, contact_person, email, phone"),
    ])

    if (dbClients) clients = dbClients
    if (dbDeals && dbDeals.length > 0) {
      deals = dbDeals.map((d: any) => ({
        ...d,
        client_name: d.clients?.name || d.client_name,
        contact_person: d.clients?.contact_person || d.contact_person,
        email: d.clients?.email || d.email,
        phone: d.clients?.phone || d.phone,
      }))
    }
  } catch (err) {
    console.warn("Deals page query notice:", err)
  }

  return (
    <Suspense fallback={<div className="p-12 text-center text-xs text-muted-foreground">Loading BD Pipeline...</div>}>
      <BdWorkflowClient initialDeals={deals} clients={clients} />
    </Suspense>
  )
}
