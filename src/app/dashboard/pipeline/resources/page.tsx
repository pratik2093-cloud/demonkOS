import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { ResourceLoadClient } from "@/components/pipeline/ResourceLoadClient"

export default async function ResourcesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login")

  const [{ data: members }, { data: timelogs }, { data: rates }] = await Promise.all([
    supabase.from("users").select("id, name, role").neq("role", "DIRECTOR").order("name"),
    supabase
      .from("timelogs")
      .select("user_id, hours_logged, date, project_id, projects!inner(name)")
      .gte("date", new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split("T")[0])
      .returns<Array<{ user_id: string; hours_logged: number; date: string; project_id: string; projects: { name: string } | null }>>(),
    supabase.from("global_rates").select("role_name, hourly_rate"),
  ])

  // Monthly capacity: 160 hrs per person
  const MONTHLY_CAP = 160

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Resource Load</h1>
        <p className="text-muted-foreground text-sm mt-0.5">Team capacity utilisation — current month</p>
      </div>
      <ResourceLoadClient
        members={members ?? []}
        timelogs={timelogs ?? []}
        monthlyCapacity={MONTHLY_CAP}
      />
    </div>
  )
}
