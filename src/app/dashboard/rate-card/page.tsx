import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { RateCardClient } from "@/components/rate-card/RateCardClient"

export default async function RateCardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login")

  // Director-only guard — server-side
  const { data: userData } = await supabase
    .from("users")
    .select("role")
    .eq("supabase_id", user.id)
    .single()

  if (userData?.role !== "DIRECTOR") {
    redirect("/dashboard?error=unauthorized")
  }

  // Fetch current global rates
  const { data: globalRates } = await supabase
    .from("global_rates")
    .select("*")
    .order("sort_order")

  // Fetch per-service rate cards
  const { data: serviceRates } = await supabase
    .from("rate_cards")
    .select("*")
    .order("service_type")

  // Count active projects (for the warning banner)
  const { count: activeProjectCount } = await supabase
    .from("projects")
    .select("*", { count: "exact", head: true })
    .not("status", "in", '("DELIVERED","ON_HOLD")')

  return (
    <RateCardClient
      globalRates={globalRates ?? []}
      serviceRates={serviceRates ?? []}
      activeProjectCount={activeProjectCount ?? 0}
    />
  )
}
