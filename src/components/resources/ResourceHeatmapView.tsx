"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  DEFAULT_TEAM_RESOURCES,
  TeamMemberResource,
  WeekAllocation,
  getTeamResources,
  reconcileTeamMembers,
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
  Plus,
} from "lucide-react"
import { cn } from "@/lib/utils"

interface ResourceHeatmapViewProps {
  members?: any[]
  projects?: any[]
  tasks?: any[]
}

export function ResourceHeatmapView({ members = [], projects = [], tasks = [] }: ResourceHeatmapViewProps) {
  const [resources, setResources] = useState<TeamMemberResource[]>(() => {
    if (members && members.length > 0) {
      return reconcileTeamMembers(members)
    }
    return getTeamResources()
  })

  const [prevMembers, setPrevMembers] = useState(members)
  if (prevMembers !== members) {
    setPrevMembers(members)
    if (members && members.length > 0) {
      setResources(reconcileTeamMembers(members))
    }
  }

  const [selectedMember, setSelectedMember] = useState<TeamMemberResource | null>(null)
  const [selectedWeekIndex, setSelectedWeekIndex] = useState<number | null>(null)

  // Calculations
  const totalCapacity = resources.length * 40 // 40h/week per person
  const week1Allocated = resources.reduce(
    (sum, r) => sum + (r.weeklyAllocations[0]?.allocatedHours || 0),
    0
  )
  const studioUtilization = totalCapacity > 0 ? Math.round((week1Allocated / totalCapacity) * 100) : 0
  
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

      {/* ── CAPACITY FORECAST WARNING STRIP ── */}
      {overAllocatedCount > 0 && (
        <div className="p-4 rounded-2xl bg-destructive/10 border border-destructive/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs animate-fade-in">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-destructive/20 text-destructive flex items-center justify-center shrink-0">
              <ShieldAlert className="h-4 w-4" />
            </div>
            <div>
              <span className="font-bold text-destructive block">⚠ CAPACITY OVERLOAD PREDICTED</span>
              <p className="text-foreground/80 text-[11px]">
                {overAllocatedCount} team member(s) exceed 100% weekly bandwidth (40h) in upcoming cycles.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link href="/dashboard/work">
              <Button size="sm" className="bg-destructive hover:bg-destructive/90 text-destructive-foreground font-bold text-xs h-7">
                Rebalance Tasks
              </Button>
            </Link>
          </div>
        </div>
      )}

      {/* 4-WEEK HEATMAP TABLE */}
      <Card className="border-slate-800 bg-slate-900/80 shadow-lg">
        <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
              <Calendar className="h-4 w-4 text-primary" /> 4-Week Bandwidth &amp; Capacity Heatmap
            </CardTitle>
            <CardDescription>Coordinated with live studio team roster and assigned deliverables</CardDescription>
          </div>
          {/* Legend */}
          <div className="flex items-center gap-3 text-[10px] font-mono">
            <span className="flex items-center gap-1 text-emerald-400">
              <span className="h-2 w-2 rounded-full bg-emerald-400"></span> &lt;80% Optimal
            </span>
            <span className="flex items-center gap-1 text-amber-400">
              <span className="h-2 w-2 rounded-full bg-amber-400"></span> 80-100% Full
            </span>
            <span className="flex items-center gap-1 text-destructive font-bold">
              <span className="h-2 w-2 rounded-full bg-destructive animate-pulse"></span> &gt;100% Over-allocated
            </span>
          </div>
        </CardHeader>

        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/60">
                <th className="text-left px-4 py-3 font-semibold text-muted-foreground">Team Member</th>
                <th className="text-left px-3 py-3 font-semibold text-muted-foreground">Role</th>
                <th className="text-center px-3 py-3 font-semibold text-muted-foreground">Week 1 (Aug 18-24)</th>
                <th className="text-center px-3 py-3 font-semibold text-muted-foreground">Week 2 (Aug 25-31)</th>
                <th className="text-center px-3 py-3 font-semibold text-muted-foreground">Week 3 (Sep 01-07)</th>
                <th className="text-center px-3 py-3 font-semibold text-muted-foreground">Week 4 (Sep 08-14)</th>
                <th className="text-right px-4 py-3 font-semibold text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {resources.map(member => (
                <tr key={member.id} className="hover:bg-slate-850/50 transition-colors">
                  {/* Name */}
                  <td className="px-4 py-3 font-medium">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-xs uppercase shrink-0">
                        {member.name.charAt(0)}
                      </div>
                      <div>
                        <Link href={`/dashboard/team/${member.id}`} className="font-bold text-foreground hover:text-primary hover:underline transition-colors block">
                          {member.name}
                        </Link>
                        <span className="text-[10px] text-muted-foreground">{member.email || "deMONK Studio Member"}</span>
                      </div>
                    </div>
                  </td>

                  {/* Role */}
                  <td className="px-3 py-3">
                    <Badge variant="outline" className="text-[9px] font-mono border-slate-700">
                      {member.role}
                    </Badge>
                  </td>

                  {/* 4 Weekly Allocation Cells */}
                  {member.weeklyAllocations.map((week, wIdx) => {
                    const pct = week.utilizationPct
                    const isOver = week.allocatedHours > 40

                    let bgClass = "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                    if (pct >= 80 && pct <= 100) {
                      bgClass = "bg-amber-500/15 text-amber-400 border-amber-500/30"
                    } else if (pct > 100) {
                      bgClass = "bg-destructive/20 text-destructive border-destructive/40 font-bold animate-pulse"
                    }

                    return (
                      <td key={wIdx} className="px-3 py-3 text-center">
                        <button
                          type="button"
                          onClick={() => handleCellClick(member, wIdx)}
                          className={cn(
                            "w-full max-w-[110px] mx-auto py-1.5 px-2 rounded-lg border text-xs font-mono transition-transform hover:scale-105 shadow-sm block text-center",
                            bgClass
                          )}
                        >
                          <span className="block font-bold">{week.allocatedHours}h / 40h</span>
                          <span className="text-[9px] opacity-80">{pct}% util</span>
                        </button>
                      </td>
                    )
                  })}

                  {/* Actions */}
                  <td className="px-4 py-3 text-right">
                    <Link href={`/dashboard/team/${member.id}`}>
                      <Button size="sm" variant="ghost" className="h-7 text-[10px] px-2 text-primary hover:bg-slate-800">
                        Profile &amp; Skills <ArrowRight className="h-3 w-3 ml-1" />
                      </Button>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* ── DETAIL MODAL FOR SELECTED CELL ── */}
      {selectedMember && selectedWeekIndex !== null && (
        <div className="p-4 rounded-2xl bg-slate-900 border border-primary/40 shadow-xl space-y-3 animate-scale-in">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <div>
              <h3 className="text-xs font-bold text-foreground flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" /> Allocation Breakdown: {selectedMember.name}
              </h3>
              <p className="text-[11px] text-muted-foreground">
                {selectedMember.weeklyAllocations[selectedWeekIndex].weekLabel} · Total Committed:{" "}
                <span className="font-mono text-primary font-bold">
                  {selectedMember.weeklyAllocations[selectedWeekIndex].allocatedHours}h / 40h
                </span>
              </p>
            </div>
            <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setSelectedMember(null)}>
              Close
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {selectedMember.weeklyAllocations[selectedWeekIndex].projects.map((proj, idx) => (
              <div key={idx} className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-foreground block">{proj.projectName}</span>
                  <span className="text-[10px] text-muted-foreground">{proj.role}</span>
                </div>
                <Badge className="bg-primary/20 text-primary border-primary/30 font-mono text-[10px]">
                  {proj.hours} hrs
                </Badge>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
