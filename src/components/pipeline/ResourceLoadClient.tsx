"use client"

import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

interface Member  { id: string; name: string; role: string }
interface Timelog  { user_id: string; hours_logged: number; date: string; project_id: string; projects: { name: string } | null }

interface Props {
  members: Member[]
  timelogs: Timelog[]
  monthlyCapacity: number
}

const ROLE_LABELS: Record<string, string> = {
  PM: "Project Manager", DESIGNER: "Designer", ENGINEER: "Engineer",
  DIRECTOR: "Director",
}

export function ResourceLoadClient({ members, timelogs, monthlyCapacity }: Props) {
  const getMemberStats = (memberId: string) => {
    const logs = timelogs.filter(t => t.user_id === memberId)
    const totalLogged = logs.reduce((s, t) => s + Number(t.hours_logged), 0)
    const pct = Math.min(Math.round((totalLogged / monthlyCapacity) * 100), 100)
    const projectsWorked = new Set(logs.map(t => t.project_id)).size

    // Group by project
    const byProject: Record<string, { name: string; hours: number }> = {}
    logs.forEach(l => {
      const pid = l.project_id
      if (!byProject[pid]) byProject[pid] = { name: l.projects?.name ?? "Unknown", hours: 0 }
      byProject[pid].hours += Number(l.hours_logged)
    })

    return { totalLogged, pct, projectsWorked, byProject }
  }

  const utilisationColor = (pct: number) =>
    pct >= 90 ? "bg-[hsl(0_84%_60%)]" : pct >= 70 ? "bg-[hsl(142_71%_45%)]" : pct >= 40 ? "bg-[hsl(38_92%_50%)]" : "bg-muted-foreground/40"

  const utilisationLabel = (pct: number) =>
    pct >= 90 ? "At capacity" : pct >= 70 ? "Healthy" : pct >= 40 ? "Available" : "Under-utilised"

  const teamTotal = timelogs.reduce((s, t) => s + Number(t.hours_logged), 0)
  const teamCapacity = members.length * monthlyCapacity

  return (
    <div className="space-y-4">
      {/* Summary bar */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Team Logged", value: `${teamTotal.toFixed(0)}h`, sub: `of ${teamCapacity}h capacity` },
          { label: "Team Utilisation", value: `${teamCapacity > 0 ? Math.round((teamTotal / teamCapacity) * 100) : 0}%`, sub: "current month" },
          { label: "Active Members", value: String(new Set(timelogs.map(t => t.user_id)).size), sub: `of ${members.length} total` },
        ].map(k => (
          <Card key={k.label} className="glass border-border/40">
            <CardContent className="p-3">
              <p className="text-xs text-muted-foreground">{k.label}</p>
              <p className="text-xl font-mono font-bold text-primary">{k.value}</p>
              <p className="text-[11px] text-muted-foreground">{k.sub}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Member cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {members.map(m => {
          const { totalLogged, pct, projectsWorked, byProject } = getMemberStats(m.id)
          const barColor = utilisationColor(pct)

          return (
            <Card key={m.id} className="border-border/40">
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="font-semibold text-sm">{m.name}</p>
                    <p className="text-[11px] text-muted-foreground">{ROLE_LABELS[m.role] ?? m.role}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-mono font-bold">{totalLogged.toFixed(1)}h</p>
                    <p className="text-[11px] text-muted-foreground">of {monthlyCapacity}h</p>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="h-2 bg-muted rounded-full overflow-hidden mb-2">
                  <div className={cn("h-full rounded-full transition-all", barColor)} style={{ width: `${pct}%` }} />
                </div>

                <div className="flex items-center justify-between text-[11px]">
                  <span className={cn(
                    pct >= 90 ? "text-[hsl(0_84%_60%)]" : pct >= 70 ? "text-[hsl(142_71%_45%)]" : "text-muted-foreground"
                  )}>{utilisationLabel(pct)} — {pct}%</span>
                  <span className="text-muted-foreground">{projectsWorked} project{projectsWorked !== 1 ? "s" : ""}</span>
                </div>

                {/* Project breakdown */}
                {Object.entries(byProject).length > 0 && (
                  <div className="mt-3 pt-3 border-t border-border/30 space-y-1">
                    {Object.entries(byProject)
                      .sort((a, b) => b[1].hours - a[1].hours)
                      .slice(0, 3)
                      .map(([pid, { name, hours }]) => (
                        <div key={pid} className="flex justify-between text-[11px]">
                          <span className="text-muted-foreground truncate max-w-[160px]">{name}</span>
                          <span className="font-mono text-foreground">{hours.toFixed(1)}h</span>
                        </div>
                      ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>

      <div className="flex">
        <Link href="/dashboard/pipeline">
          <Button variant="ghost" size="sm"><ArrowLeft className="h-4 w-4 mr-1" /> Back to Pipeline</Button>
        </Link>
      </div>
    </div>
  )
}
