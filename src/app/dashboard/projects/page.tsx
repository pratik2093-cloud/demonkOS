import { redirect } from "next/navigation"
import Link from "next/link"
import { createClient } from "@/lib/supabase/server"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { formatINR } from "@/lib/pricing"
import { Plus, Lock } from "lucide-react"

const STATUS_VARIANTS: Record<string, "success" | "info" | "warning" | "danger" | "secondary" | "orange"> = {
  LEAD: "secondary", DISCOVERY: "info", STRATEGY: "info", CONCEPT: "warning",
  DESIGN: "orange", REVIEW: "warning", APPROVED: "success", DELIVERED: "success", ON_HOLD: "danger",
}

const HEALTH_VARIANTS: Record<string, "success" | "warning" | "danger"> = {
  GREEN: "success", YELLOW: "warning", RED: "danger",
}

export default async function ProjectsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login")

  const { data: userData } = await supabase.from("users").select("role").eq("supabase_id", user.id).single()
  const role = userData?.role
  const canCreate = ["DIRECTOR", "PM"].includes(role ?? "")

  const { data: projects } = await supabase
    .from("projects")
    .select("id, name, status, health, service_type, quoted_price, floor_price, pricing_locked, clients(name)")
    .order("updated_at", { ascending: false })

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Projects</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {projects?.length ?? 0} project{projects?.length !== 1 ? "s" : ""}
          </p>
        </div>
        {canCreate && (
          <Link href="/dashboard/projects/new">
            <Button><Plus className="h-4 w-4" /> New Project</Button>
          </Link>
        )}
      </div>

      {!projects?.length ? (
        <div className="text-center py-24 text-muted-foreground">
          <p className="text-lg font-medium mb-2">No projects yet</p>
          {canCreate && (
            <Link href="/dashboard/projects/new">
              <Button variant="outline" className="mt-2"><Plus className="h-4 w-4" /> Create First Project</Button>
            </Link>
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-border overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                <th className="text-left px-4 py-3 text-muted-foreground font-medium">Project</th>
                <th className="text-left px-4 py-3 text-muted-foreground font-medium">Client</th>
                <th className="text-left px-4 py-3 text-muted-foreground font-medium">Type</th>
                <th className="text-center px-4 py-3 text-muted-foreground font-medium">Status</th>
                <th className="text-center px-4 py-3 text-muted-foreground font-medium">Health</th>
                <th className="text-right px-4 py-3 text-muted-foreground font-medium">Quoted Price</th>
                <th className="text-right px-4 py-3 text-muted-foreground font-medium">Floor Price</th>
                <th className="w-24" />
              </tr>
            </thead>
            <tbody>
              {projects.map((p: any) => (
                <tr key={p.id} className="border-b border-border/30 hover:bg-muted/20 transition-colors group">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{p.name}</span>
                      {p.pricing_locked && <Lock className="h-3 w-3 text-[hsl(38_92%_50%)]" />}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{p.clients?.name ?? "—"}</td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{String(p.service_type).replace(/_/g, " ")}</td>
                  <td className="px-4 py-3 text-center">
                    <Badge variant={STATUS_VARIANTS[p.status] ?? "secondary"} className="text-[10px]">
                      {String(p.status).replace(/_/g, " ")}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <Badge variant={HEALTH_VARIANTS[p.health] ?? "success"} className="text-[10px]">
                      {p.health}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-semibold text-primary">
                    {formatINR(Number(p.quoted_price))}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs text-muted-foreground">
                    {formatINR(Number(p.floor_price))}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex gap-1 justify-end opacity-0 group-hover:opacity-100 transition-opacity">
                      <Link href={`/dashboard/projects/${p.id}/tasks`}>
                        <Button variant="ghost" size="sm">Tasks</Button>
                      </Link>
                      <Link href={`/dashboard/projects/${p.id}/edit`}>
                        <Button variant="ghost" size="sm">Edit →</Button>
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
