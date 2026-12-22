import { Suspense } from "react"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { BdWorkflowClient } from "@/components/bd/BdWorkflowClient"
import { getMemoryDeals, saveMemoryDeal, DealRecord } from "@/lib/deals_store"

export const dynamic = "force-dynamic"
export const revalidate = 0

export default async function DealsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login")

  const { data: userData } = await supabase
    .from("users")
    .select("role")
    .eq("supabase_id", user.id)
    .maybeSingle()

  if (!["DIRECTOR", "PM"].includes(userData?.role ?? "")) {
    redirect("/dashboard")
  }

  let deals: DealRecord[] = getMemoryDeals()
  let clients: any[] = []

  try {
    const [{ data: dbContracts }, { data: dbClients }] = await Promise.all([
      supabase
        .from("contracts")
        .select("*, clients(id, name, contact_person, email, phone)")
        .order("created_at", { ascending: false }),
      supabase.from("clients").select("id, name, contact_person, email, phone").order("name"),
    ])

    if (dbClients) clients = dbClients

    if (dbContracts && dbContracts.length > 0) {
      const persistentDeals: DealRecord[] = dbContracts.map((c: any) => {
        let stage: any = "INTAKE"
        if (c.status === "SIGNED" || c.status === "ACTIVE") stage = "WON_SPAWNED"
        else if (c.status === "SENT") stage = "SENT_FOR_SIGNATURE"
        else if (c.terms_and_conditions && c.terms_and_conditions.length > 50) stage = "AGREEMENT_DRAFT"
        else if (c.scope_markdown && c.scope_markdown.length > 50) stage = "SCOPING"

        return {
          id: c.id,
          title: c.title || "Creative Deal",
          client_id: c.client_id || c.clients?.id || null,
          client_name: c.clients?.name || undefined,
          contact_person: c.clients?.contact_person || undefined,
          email: c.clients?.email || undefined,
          phone: c.clients?.phone || undefined,
          deal_stage: stage,
          service_type: "WEBSITE_DESIGN",
          target_value: Number(c.total_contract_value) || 350000,
          currency: c.currency || "INR",
          icp_score: 90,
          lead_status: "HOT",
          template_id: "tpl-web-master",
          contract_id: c.id,
          contract_number: c.contract_number,
          signing_token: c.signing_token || `token-${c.id}`,
          sow_markdown: c.scope_markdown,
          sop_markdown: c.terms_and_conditions,
          vault_documents: [],
          project_id: c.project_id || null,
          created_at: c.created_at,
          updated_at: c.updated_at || c.created_at,
        }
      })

      persistentDeals.forEach(d => saveMemoryDeal(d))
      deals = getMemoryDeals()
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
