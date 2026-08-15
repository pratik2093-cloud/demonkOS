import { redirect } from "next/navigation"
import Link from "next/link"
import { createClient } from "@/lib/supabase/server"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { formatINR } from "@/lib/pricing"
import { FolderKanban, TrendingUp, Clock, IndianRupee, ArrowRight } from "lucide-react"
import { AttendanceWidget } from "@/components/attendance/AttendanceWidget"

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login")

  const [
    { data: userData },
    { count: projectCount },
    { data: totals },
    { data: activeProjects },
  ] = await Promise.all([
    supabase.from("users").select("id").eq("supabase_id", user.id).maybeSingle(),
    supabase.from("projects").select("*", { count: "exact", head: true }),
    supabase.from("projects").select("quoted_price"),
    supabase.from("projects")
      .select("id, name, status, health, service_type, quoted_price, clients(name)")
      .order("updated_at", { ascending: false })
      .limit(5),
  ])

  const totalPipelineValue = (totals ?? []).reduce(
    (sum, p) => sum + Number(p.quoted_price ?? 0), 0
  )
  const count = projectCount ?? 0
  const currentUserId = userData?.id ?? user.id

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Studio Dashboard</h1>
          <p className="text-muted-foreground text-sm mt-1">deMONK Studio OS — Pune</p>
        </div>
        <div className="w-full sm:w-72 shrink-0">
          <AttendanceWidget currentUserId={currentUserId} />
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: "Total Projects",    value: count.toString(),                                                          icon: FolderKanban, color: "text-[hsl(217_91%_60%)]" },
          { label: "Pipeline Value",    value: formatINR(totalPipelineValue),                                              icon: IndianRupee,  color: "text-primary" },
          { label: "Active Projects",   value: (activeProjects?.length ?? 0).toString(),                                  icon: TrendingUp,   color: "text-[hsl(142_71%_45%)]" },
          { label: "Avg Project Value", value: count > 0 ? formatINR(totalPipelineValue / count) : "—",                  icon: Clock,        color: "text-[hsl(38_92%_50%)]" },
        ].map((kpi) => (
          <Card key={kpi.label} className="glass border-border/40 hover:border-border/80 transition-colors">
            <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-xs font-medium text-muted-foreground">{kpi.label}</CardTitle>
              <kpi.icon className={`h-4 w-4 ${kpi.color}`} />
            </CardHeader>
            <CardContent>
              <div className={`text-xl font-bold font-mono ${kpi.color}`}>{kpi.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Recent Projects */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Recent Projects</CardTitle>
          <Link href="/dashboard/projects" className="text-xs text-primary hover:underline flex items-center gap-1">
            View all <ArrowRight className="h-3 w-3" />
          </Link>
        </CardHeader>
        <CardContent className="p-0">
          {!activeProjects?.length ? (
            <div className="text-center py-12 text-muted-foreground text-sm">
              No projects yet.{" "}
              <Link href="/dashboard/projects/new" className="text-primary hover:underline">
                Create your first project →
              </Link>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/50">
                  <th className="text-left px-4 py-2.5 text-muted-foreground font-medium">Project</th>
                  <th className="text-left px-4 py-2.5 text-muted-foreground font-medium">Client</th>
                  <th className="text-left px-4 py-2.5 text-muted-foreground font-medium">Type</th>
                  <th className="text-left px-4 py-2.5 text-muted-foreground font-medium">Status</th>
                  <th className="text-right px-4 py-2.5 text-muted-foreground font-medium">Quoted Price</th>
                </tr>
              </thead>
              <tbody>
                {activeProjects.map((p: any) => (
                  <tr key={p.id} className="border-b border-border/30 hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-3">
                      <Link href={`/dashboard/projects/${p.id}/edit`} className="font-medium hover:text-primary transition-colors">
                        {p.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{p.clients?.name ?? "—"}</td>
                    <td className="px-4 py-3 text-muted-foreground text-xs">{String(p.service_type).replace(/_/g, " ")}</td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={p.status === "DELIVERED" ? "success" : p.status === "APPROVED" ? "info" : "secondary"}
                        className="text-[10px]"
                      >
                        {p.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-primary">
                      {formatINR(Number(p.quoted_price))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
