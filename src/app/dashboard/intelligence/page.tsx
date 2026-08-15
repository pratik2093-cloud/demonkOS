import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { IntelligenceClient } from "@/components/intelligence/IntelligenceClient"

export default async function IntelligencePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login")

  const { data: userData } = await supabase.from("users").select("role").eq("supabase_id", user.id).single()
  if (!["DIRECTOR", "PM"].includes(userData?.role ?? "")) redirect("/dashboard")

  // ── Fetch all data needed for 10 KPIs + 5 charts ──────────
  const [
    { data: projects },
    { data: invoices },
    { data: timelogs },
    { data: tasks },
    { data: members },
    { data: globalRates },
  ] = await Promise.all([
    supabase.from("projects").select("id, name, service_type, status, quoted_price, floor_price, start_date, end_date, direct_labour_cost, created_at"),
    supabase.from("invoices").select("id, project_id, amount, total_amount, status, due_date, paid_date, created_at"),
    supabase.from("timelogs").select("user_id, project_id, hours_logged, is_billable, date"),
    supabase.from("tasks").select("id, project_id, status, estimated_hours"),
    supabase.from("users").select("id, name, role").neq("role", "DIRECTOR"),
    supabase.from("global_rates").select("role_name, hourly_rate"),
  ])

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Studio Intelligence</h1>
        <p className="text-muted-foreground text-sm mt-0.5">Real-time studio health · Director / PM only</p>
      </div>

      <IntelligenceClient
        projects={projects ?? []}
        invoices={invoices ?? []}
        timelogs={timelogs ?? []}
        tasks={tasks ?? []}
        members={members ?? []}
        globalRates={globalRates ?? []}
      />
    </div>
  )
}
