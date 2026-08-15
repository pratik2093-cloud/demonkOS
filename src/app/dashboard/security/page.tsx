import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { SecurityAuditDashboardClient } from "@/components/security/SecurityAuditDashboardClient"

export default async function SecurityDashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login")

  const [
    { data: userData },
    { data: logs },
    { count: totalUsers },
  ] = await Promise.all([
    supabase.from("users").select("role, email").eq("supabase_id", user.id).single(),
    supabase.from("audit_logs").select("*").order("created_at", { ascending: false }).limit(100),
    supabase.from("users").select("*", { count: "exact", head: true }),
  ])

  const role = userData?.role ?? "DESIGNER"

  // Only Directors and PMs can view system security logs
  if (!["DIRECTOR", "PM"].includes(role)) {
    redirect("/dashboard")
  }

  return (
    <SecurityAuditDashboardClient
      initialLogs={logs ?? []}
      role={role}
      userEmail={user.email || ""}
      totalUsers={totalUsers ?? 0}
    />
  )
}
