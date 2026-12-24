import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { AttendanceWidget } from "@/components/attendance/AttendanceWidget"
import { HomeAttentionClient } from "@/components/home/HomeAttentionClient"

export const dynamic = "force-dynamic"
export const revalidate = 0

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login")

  const [
    { data: userData },
    { data: totals },
    { data: activeProjects },
    { data: unpaidInvoices },
    { data: activeTasks },
    { data: pendingReviews },
  ] = await Promise.all([
    supabase.from("users").select("id, name, role").eq("supabase_id", user.id).maybeSingle(),
    supabase.from("projects").select("quoted_price"),
    supabase.from("projects")
      .select("id, name, status, health, service_type, quoted_price, clients(name)")
      .order("updated_at", { ascending: false })
      .limit(6),
    supabase.from("invoices").select("id, invoice_number, milestone_name, total_amount, status, due_date, project_id, projects(id, name, clients(name))").in("status", ["INVOICE_SENT", "OVERDUE", "NOT_INVOICED"]),
    supabase.from("tasks").select("id, name, status, estimated_hours, actual_hours, project_id, stage_id, projects(id, name), project_stages(stage_name)").in("status", ["TODO", "NOT_STARTED", "IN_PROGRESS", "IN_REVIEW"]).order("created_at", { ascending: false }).limit(6),
    supabase.from("client_reviews").select("id, milestone_name, status, project_id, projects(id, name)").eq("status", "PENDING").limit(5),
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

  const formattedTodayTasks = (activeTasks ?? []).map((t: any) => ({
    id: t.id,
    name: t.name,
    projectName: t.projects?.name || "Studio Project",
    projectId: t.project_id || "",
    stageName: t.project_stages?.stage_name || "General Execution",
    estimatedHours: Number(t.estimated_hours || 4),
    loggedHours: Number(t.actual_hours || 0),
    status: t.status || "TODO",
  }))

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
        initialTasks={formattedTodayTasks}
        unpaidInvoices={unpaidInvoices ?? []}
        pendingReviews={pendingReviews ?? []}
      />
    </div>
  )
}
