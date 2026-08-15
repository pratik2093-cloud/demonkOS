import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { ProjectEditor } from "@/components/projects/ProjectEditor"

export default async function NewProjectPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login")

  const { data: userData } = await supabase.from("users").select("role").eq("supabase_id", user.id).single()
  const role = userData?.role
  if (role === "DESIGNER" || role === "ENGINEER") redirect("/dashboard/projects")

  const [
    { data: globalRates },
    { data: serviceRates },
    { data: clients },
  ] = await Promise.all([
    supabase.from("global_rates").select("*").order("sort_order"),
    supabase.from("rate_cards").select("*"),
    supabase.from("clients").select("id, name").order("name"),
  ])

  const serviceDefaults = Object.fromEntries(
    (serviceRates ?? []).map((r: any) => [
      r.service_type,
      {
        marginPct: Number(r.margin_pct),
        commissionPct: Number(r.commission_pct),
        negotiationBufferPct: Number(r.negotiation_buffer_pct),
      },
    ])
  )

  return (
    <ProjectEditor
      globalRates={(globalRates ?? []).map((r: any) => ({
        role_name: r.role_name,
        hourly_rate: Number(r.hourly_rate),
      }))}
      serviceDefaults={serviceDefaults}
      clients={(clients ?? []).map((c: any) => ({ id: c.id, name: c.name }))}
    />
  )
}
