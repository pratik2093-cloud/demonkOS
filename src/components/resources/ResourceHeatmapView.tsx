"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  DEFAULT_TEAM_RESOURCES,
  TeamMemberResource,
  WeekAllocation,
} from "@/lib/resources_store"
import {
  Calendar,
  AlertTriangle,
  CheckCircle2,
  Clock,
  User,
  Layers,
  Sparkles,
  TrendingUp,
  Activity,
  ArrowRight,
  ShieldAlert,
} from "lucide-react"
import { cn } from "@/lib/utils"

export function ResourceHeatmapView() {
  const [resources, setResources] = useState<TeamMemberResource[]>(DEFAULT_TEAM_RESOURCES)
  const [selectedMember, setSelectedMember] = useState<TeamMemberResource | null>(null)
  const [selectedWeekIndex, setSelectedWeekIndex] = useState<number | null>(null)

  // Calculations
  const totalCapacity = resources.length * 40 // 40h/week per person
  const week1Allocated = resources.reduce(
    (sum, r) => sum + (r.weeklyAllocations[0]?.allocatedHours || 0),
    0
  )
  const studioUtilization = Math.round((week1Allocated / totalCapacity) * 100)
  
  const overAllocatedCount = resources.filter(r =>
    r.weeklyAllocations.some((w: WeekAllocation) => w.allocatedHours > 40)
  ).length

  const handleCellClick = (member: TeamMemberResource, weekIdx: number) => {
    setSelectedMember(member)
    setSelectedWeekIndex(weekIdx)
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="bg-slate-900/80 border-slate-800 shadow-md">
          <CardContent className="p-3.5">
            <p className="text-xs text-muted-foreground">Total Studio Capacity</p>
            <p className="text-xl font-mono font-bold text-foreground mt-1">{totalCapacity} hrs/wk</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/80 border-slate-800 shadow-md">
          <CardContent className="p-3.5">
            <p className="text-xs text-muted-foreground">Week 1 Allocated</p>
            <p className="text-xl font-mono font-bold text-primary mt-1">{week1Allocated} hrs</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/80 border-slate-800 shadow-md">
          <CardContent className="p-3.5">
            <p className="text-xs text-muted-foreground">Studio Utilization</p>
            <p className={cn("text-xl font-mono font-bold mt-1", studioUtilization > 85 ? "text-amber-400" : "text-emerald-400")}>
              {studioUtilization}%
            </p>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/80 border-slate-800 shadow-md">
          <CardContent className="p-3.5">
            <p className="text-xs text-muted-foreground">Over-Allocated Alerts</p>
            <p className={cn("text-xl font-mono font-bold mt-1", overAllocatedCount > 0 ? "text-destructive" : "text-muted-foreground")}>
              {overAllocatedCount} Members
            </p>
          </CardContent>
        </Card>
      </div>

      {/* 4-WEEK HEATMAP TABLE */}
      <Card className="border-slate-800 bg-slate-900/80 shadow-lg">
        <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
              <Calendar className="h-4 w-4 text-primary" /> 4-Week Bandwidth &amp; Capacity Heatmap
            </CardTitle>
            <CardDescription>Click any cell to inspect breakdown or rebalance project allocations</CardDescription>
          </div>
          {/* Legend */}
          <div className="flex items-center gap-3 text-[10px] font-mono">
            <span className="flex items-center gap-1 text-emerald-400">
              <span className="h-2 w-2 rounded-full bg-emerald-400"></span> &lt;80% Optimal
            </span>
            <span className="flex items-center gap-1 text-amber-400">
              <span className="h-2 w-2 rounded-full bg-amber-400"></span> 80-100% Near-Cap
            </span>
            <span className="flex items-center gap-1 text-destructive font-bold">
              <span className="h-2 w-2 rounded-full bg-destructive"></span> &gt;100% Over-Allocated
            </span>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/50 text-muted-foreground">
                  <th className="px-4 py-3 text-left font-medium">Team Member</th>
                  <th className="px-4 py-3 text-left font-medium">Department</th>
                  <th className="px-4 py-3 text-center font-medium">Week 1 (Aug 18-24)</th>
                  <th className="px-4 py-3 text-center font-medium">Week 2 (Aug 25-31)</th>
                  <th className="px-4 py-3 text-center font-medium">Week 3 (Sep 01-07)</th>
                  <th className="px-4 py-3 text-center font-medium">Week 4 (Sep 08-14)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {resources.map(member => (
                  <tr key={member.id} className="hover:bg-slate-800/30 transition-colors">
                    {/* Member Profile */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-xs shrink-0">
                          {member.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-bold text-foreground">{member.name}</p>
                          <p className="text-[10px] text-muted-foreground">{member.role}</p>
                        </div>
                      </div>
                    </td>

                    {/* Department */}
                    <td className="px-4 py-3">
                      <Badge variant="outline" className="text-[10px]">
                        {member.department}
                      </Badge>
                    </td>

                    {/* 4 Weekly Cells */}
                    {member.weeklyAllocations.map((week: WeekAllocation, wIdx: number) => {
                      const isOver = week.allocatedHours > 40
                      const isNear = week.allocatedHours >= 32 && week.allocatedHours <= 40
                      const isSelected =
                        selectedMember?.id === member.id && selectedWeekIndex === wIdx

                      return (
                        <td key={wIdx} className="px-4 py-3 text-center">
                          <button
                            type="button"
                            onClick={() => handleCellClick(member, wIdx)}
                            className={cn(
                              "w-full py-2 px-3 rounded-xl border font-mono text-xs font-bold transition-all flex flex-col items-center justify-center gap-0.5",
                              isOver
                                ? "bg-destructive/15 text-destructive border-destructive/40 shadow-sm animate-pulse"
                                : isNear
                                ? "bg-amber-500/10 text-amber-400 border-amber-500/30"
                                : "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
                              isSelected && "ring-2 ring-primary"
                            )}
                          >
                            <span>{week.allocatedHours} hrs / 40h</span>
                            <span className="text-[10px] font-normal opacity-80">
                              {week.utilizationPct}% cap
                            </span>
                          </button>
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* SELECTED WEEK PROJECT BREAKDOWN DRAWER */}
      {selectedMember && selectedWeekIndex !== null && (
        <Card className="border-primary/40 bg-slate-900/90 shadow-xl animate-scale-in">
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                <Layers className="h-4 w-4 text-primary" />
                {selectedMember.name} • {selectedMember.weeklyAllocations[selectedWeekIndex].weekLabel} Breakdown
              </CardTitle>
              <CardDescription>
                Allocated: {selectedMember.weeklyAllocations[selectedWeekIndex].allocatedHours} hours across {selectedMember.weeklyAllocations[selectedWeekIndex].projects.length} project commitments
              </CardDescription>
            </div>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setSelectedMember(null)
                setSelectedWeekIndex(null)
              }}
              className="text-xs text-muted-foreground"
            >
              Close Details
            </Button>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {selectedMember.weeklyAllocations[selectedWeekIndex].projects.map((proj: any, idx: number) => (
                <div key={idx} className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-foreground">{proj.projectName}</span>
                    <Badge className="bg-primary/20 text-primary border-primary/30 font-mono text-[10px]">
                      {proj.hours} hrs
                    </Badge>
                  </div>
                  <p className="text-[11px] text-muted-foreground">Role: {proj.role}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* REAL-TIME WORKLOAD & RUNNING STOPWATCHES */}
      <Card className="border-slate-800 bg-slate-900/70 shadow-lg">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
            <Activity className="h-4 w-4 text-emerald-400" /> Live Real-Time Studio Activity &amp; Active Timers
          </CardTitle>
          <CardDescription>Real-time tasks currently being logged by the team</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {resources.map(member => {
              if (!member.activeTask) return null
              return (
                <div
                  key={member.id}
                  className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1 truncate">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-foreground">{member.name}</span>
                      {member.activeTask.isTimerRunning && (
                        <span className="flex items-center gap-1 text-[10px] text-emerald-400 font-mono font-bold bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/30">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping"></span> Live Timer Active
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-muted-foreground truncate">
                      Task: <span className="text-slate-200 font-medium">{member.activeTask.taskName}</span> ({member.activeTask.projectName})
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-mono text-primary font-bold">
                      {Math.floor(member.activeTask.timerSeconds / 3600)}h {Math.floor((member.activeTask.timerSeconds % 3600) / 60)}m
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
