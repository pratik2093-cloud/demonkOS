import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { AttendanceWidget } from "@/components/attendance/AttendanceWidget"
import { HomeAttentionClient } from "@/components/home/HomeAttentionClient"

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login")

  const [
    { data: userData },
    { data: totals },
    { data: activeProjects },
    { data: unpaidInvoices },
  ] = await Promise.all([
    supabase.from("users").select("id, name, role").eq("supabase_id", user.id).maybeSingle(),
    supabase.from("projects").select("quoted_price"),
    supabase.from("projects")
      .select("id, name, status, health, service_type, quoted_price, clients(name)")
      .order("updated_at", { ascending: false })
      .limit(5),
    supabase.from("invoices").select("total_amount, status").in("status", ["SENT", "OVERDUE", "NOT_INVOICED"]),
  ])

  const totalPipelineValue = (totals ?? []).reduce(
    (sum, p) => sum + Number(p.quoted_price ?? 0), 0
  )

  const unpaidInvoicesCount = (unpaidInvoices ?? []).length
  const unpaidInvoicesTotal = (unpaidInvoices ?? []).reduce(
    (sum, inv) => sum + Number(inv.total_amount ?? 0), 0
  )

  const currentUserId = userData?.id ?? user.id
  const userName = userData?.name ?? user.email?.split("@")[0] ?? "Studio Member"
  const role = userData?.role ?? "DESIGNER"

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Welcome & Attendance Check-in Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Welcome back, {userName.split(" ")[0]} 👋
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Operational Attention Center · deMONK Studio OS
          </p>
        </div>
        <div className="w-full sm:w-72 shrink-0">
          <AttendanceWidget currentUserId={currentUserId} />
        </div>
      </div>

      {/* Main Attention & Active Work Dashboard */}
      <HomeAttentionClient
        userName={userName}
        role={role}
        currentUserId={currentUserId}
        activeProjects={activeProjects ?? []}
        totalPipelineValue={totalPipelineValue}
        unpaidInvoicesCount={unpaidInvoicesCount}
        unpaidInvoicesTotal={unpaidInvoicesTotal}
      />
    </div>
  )
}
