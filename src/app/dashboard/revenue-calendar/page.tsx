import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { RevenueCalendarClient } from "@/components/invoices/RevenueCalendarClient"

export default async function RevenueCalendarPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login")

  const { data: userData } = await supabase.from("users").select("role").eq("supabase_id", user.id).single()
  if (!["DIRECTOR", "PM"].includes(userData?.role ?? "")) redirect("/dashboard")

  const { data: invoices } = await supabase
    .from("invoices")
    .select("id, project_id, milestone_name, amount, total_amount, status, due_date, paid_date, invoice_number, projects(name, clients(name))")
    .order("due_date", { ascending: true })

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Revenue Calendar</h1>
        <p className="text-muted-foreground text-sm mt-1">Expected vs actual payments across all projects</p>
      </div>
      <RevenueCalendarClient invoices={(invoices ?? []) as any[]} />
    </div>
  )
}
