"use client"

import { useState, useMemo } from "react"
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { format, addDays, differenceInDays, eachDayOfInterval, parseISO } from "date-fns"
import { formatINR } from "@/lib/pricing"
import {
  Calendar,
  Sparkles,
  Zap,
  CheckCircle2,
  Clock,
  ChevronRight,
  Flag,
  Loader2,
  Sliders,
  DollarSign,
} from "lucide-react"

export interface Stage {
  id: string
  stage_name: string
  role_name: string
  sort_order: number
  hrs_per_person?: number
  num_people?: number
  hourly_rate?: number
  start_date: string | null
  end_date: string | null
  progress: number
  stage_cost: number
  total_hours: number
  is_pre_task?: boolean
}

interface Props {
  projectId: string
  stages: Stage[]
  projectName: string
  role: string
  invoices?: any[]
  onStagesChange?: (stages: Stage[]) => void
}

export function GanttClient({
  projectId,
  stages: initialStages,
  projectName,
  role,
  invoices = [],
  onStagesChange,
}: Props) {
  const [stages, setStages] = useState<Stage[]>(initialStages)
  const [saving, setSaving] = useState<string | null>(null)
  const [isAutoScheduling, setIsAutoScheduling] = useState(false)
  const [editingStage, setEditingStage] = useState<Stage | null>(null)

  const DAY_WIDTH = 32 // pixels per day

  // Calculate global date range
  const { startDate, endDate, days, totalDays, totalCost, overallProgress } = useMemo(() => {
    let minDate = new Date()
    let maxDate = addDays(new Date(), 45)

    let tc = 0
    let totalProg = 0
    let stagesWithCost = 0

    stages.forEach(s => {
      tc += (s.stage_cost || 0)
      if (s.stage_cost > 0) {
        totalProg += (s.progress || 0) * s.stage_cost
        stagesWithCost += s.stage_cost
      }

      if (s.start_date) {
        try {
          const sd = new Date(s.start_date)
          if (!isNaN(sd.getTime()) && sd < minDate) minDate = sd
        } catch (_) {}
      }
      if (s.end_date) {
        try {
          const ed = new Date(s.end_date)
          if (!isNaN(ed.getTime()) && ed > maxDate) maxDate = ed
        } catch (_) {}
      }
    })

    // Pad dates for clean scrolling
    minDate = addDays(minDate, -3)
    maxDate = addDays(maxDate, 10)

    const ds = eachDayOfInterval({ start: minDate, end: maxDate })
    const prog = stagesWithCost > 0 ? Math.round(totalProg / stagesWithCost) : 0

    return {
      startDate: minDate,
      endDate: maxDate,
      days: ds,
      totalDays: ds.length,
      totalCost: tc,
      overallProgress: prog,
    }
  }, [stages])

  const handleUpdate = async (stageId: string, updates: Partial<Stage>) => {
    setSaving(stageId)
    try {
      const res = await fetch(`/api/projects/${projectId}/stages`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stageId,
          ...updates,
          startDate: updates.start_date,
          endDate: updates.end_date,
        }),
      })
      if (!res.ok) throw new Error("Failed to update stage")
      const updated = await res.json()
      const nextStages = stages.map(s => (s.id === stageId ? { ...s, ...updated } : s))
      setStages(nextStages)
      onStagesChange?.(nextStages)
      setEditingStage(null)
    } catch (e) {
      console.error(e)
    } finally {
      setSaving(null)
    }
  }

  // 1-Click Auto-Schedule All Stages sequentially
  const handleAutoSchedule = async () => {
    if (stages.length === 0) return
    setIsAutoScheduling(true)

    let currentDate = new Date()
    const scheduled = stages.map((s, idx) => {
      const durationDays = Math.max(3, Math.ceil((s.total_hours || 16) / 8))
      const stageStart = new Date(currentDate)
      const stageEnd = addDays(stageStart, durationDays)
      currentDate = addDays(stageEnd, 1) // next stage starts after

      return {
        id: s.id,
        stage_name: s.stage_name,
        role_name: s.role_name,
        sort_order: s.sort_order ?? idx,
        start_date: stageStart.toISOString().split("T")[0],
        end_date: stageEnd.toISOString().split("T")[0],
        progress: s.progress || (idx === 0 ? 100 : idx === 1 ? 40 : 0),
        stage_cost: s.stage_cost,
        total_hours: s.total_hours,
      }
    })

    try {
      const res = await fetch(`/api/projects/${projectId}/stages`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stages: scheduled }),
      })
      if (res.ok) {
        setStages(scheduled)
        onStagesChange?.(scheduled)
      }
    } catch (err) {
      console.error("Auto schedule error:", err)
    } finally {
      setIsAutoScheduling(false)
    }
  }

  const today = new Date()
  const todayOffset = Math.max(0, differenceInDays(today, startDate)) * DAY_WIDTH

  return (
    <div className="space-y-4">
      {/* ── TOP TIMELINE CONTROLS & SUMMARY BANNER ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-slate-900 border border-slate-800 shadow-md">
        <div className="flex items-center gap-4">
          <div className="h-10 w-10 rounded-xl bg-primary/20 text-primary flex items-center justify-center font-bold">
            <Calendar className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-sm text-foreground">Project Timeline &amp; Milestone Gantt</h3>
              <Badge className="bg-primary/20 text-primary text-[10px] font-bold">
                {stages.length} Delivery Stages
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              {format(startDate, "MMM d, yyyy")} ➔ {format(endDate, "MMM d, yyyy")} ({totalDays} calendar days)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            size="sm"
            onClick={handleAutoSchedule}
            disabled={isAutoScheduling || stages.length === 0}
            className="bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold flex items-center gap-1.5 shadow-sm"
          >
            {isAutoScheduling ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Zap className="h-3.5 w-3.5" />}
            Auto-Schedule Stages
          </Button>
        </div>
      </div>

      {/* ── MILESTONE INVOICES FLAGS ROW ── */}
      {invoices.length > 0 && (
        <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center gap-4 overflow-x-auto text-xs hide-scrollbar">
          <span className="font-mono text-muted-foreground text-[10px] uppercase font-bold shrink-0 flex items-center gap-1">
            <Flag className="h-3 w-3 text-amber-400" /> Milestone Invoices:
          </span>
          {invoices.map((inv, idx) => (
            <div key={inv.id || idx} className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 shrink-0">
              <span className="font-bold text-foreground">{inv.milestone_name || `Milestone ${idx + 1}`}</span>
              <span className="font-mono text-primary font-bold">{formatINR(inv.total_amount || inv.amount)}</span>
              {inv.due_date && <span className="text-[10px] text-muted-foreground font-mono">Due: {inv.due_date}</span>}
              <span className={cn("text-[9px] px-1.5 py-0.5 rounded font-bold", inv.status === "PAID" ? "bg-emerald-500/20 text-emerald-400" : "bg-slate-800 text-slate-300")}>
                {inv.status}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* ── GANTT MAIN CONTAINER ── */}
      <div className="flex flex-col border border-slate-800 rounded-2xl bg-slate-950 overflow-hidden shadow-xl">
        <div className="flex flex-1 overflow-hidden h-[540px]">
          {/* Left Fixed Panel: Stage Names */}
          <div className="w-[300px] flex-shrink-0 border-r border-slate-800 flex flex-col bg-slate-900/90 z-10">
            <div className="h-14 flex items-center justify-between px-4 border-b border-slate-800 text-xs font-mono font-bold text-muted-foreground uppercase">
              <span>Stage &amp; Discipline</span>
              <span>Hours / Cost</span>
            </div>
            <div className="flex-1 overflow-y-auto overflow-x-hidden divide-y divide-slate-800/60">
              {stages.length === 0 ? (
                <div className="p-6 text-center text-xs text-muted-foreground">
                  No stages loaded. Click &quot;Auto-Schedule Stages&quot; or spawn template.
                </div>
              ) : (
                stages.map(stage => {
                  const isPreTask = stage.stage_name.toLowerCase().includes("pre-project") || stage.stage_name.toLowerCase().includes("business development")
                  return (
                    <div
                      key={stage.id}
                      onClick={() => setEditingStage(stage)}
                      className="h-14 flex items-center justify-between px-4 hover:bg-slate-800/50 cursor-pointer transition-colors group"
                    >
                      <div className="truncate pr-2">
                        <div className="font-semibold text-xs text-foreground truncate group-hover:text-primary flex items-center gap-1.5">
                          {stage.stage_name}
                          {isPreTask && <span className="text-[9px] bg-amber-500/20 text-amber-400 font-bold px-1 rounded">Pre</span>}
                        </div>
                        <div className="text-[10px] text-muted-foreground truncate">{stage.role_name}</div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono text-xs text-primary font-bold">{formatINR(stage.stage_cost || 0)}</div>
                        <div className="text-[10px] text-muted-foreground font-mono">{stage.total_hours || 0} hrs</div>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </div>

          {/* Right Horizontally Scrollable Timeline Grid */}
          <div className="flex-1 overflow-auto relative bg-slate-950">
            {/* Header: Months & Days */}
            <div className="h-14 border-b border-slate-800 flex flex-col sticky top-0 bg-slate-900 z-20 w-fit">
              {/* Days Numbers */}
              <div className="flex flex-1 items-center">
                {days.map((d, i) => {
                  const isToday = differenceInDays(d, today) === 0
                  return (
                    <div
                      key={i}
                      style={{ width: DAY_WIDTH }}
                      className={cn(
                        "h-full flex flex-col items-center justify-center border-r border-slate-800/80 text-[10px] font-mono",
                        isToday ? "bg-primary/20 text-primary font-bold" : "text-muted-foreground"
                      )}
                    >
                      <span className="text-[9px] uppercase">{format(d, "EEE")[0]}</span>
                      <span>{format(d, "d")}</span>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Stage Timeline Bars */}
            <div className="relative w-fit divide-y divide-slate-800/40 min-h-[460px]">
              {/* Vertical Red Today Line */}
              {todayOffset >= 0 && (
                <div
                  className="absolute top-0 bottom-0 z-10 w-[2px] bg-red-500 pointer-events-none shadow-[0_0_8px_rgba(239,68,68,0.8)]"
                  style={{ left: `${todayOffset + DAY_WIDTH / 2}px` }}
                >
                  <span className="absolute -top-5 -left-4 text-[9px] font-mono font-bold bg-red-500 text-white px-1.5 py-0.5 rounded shadow">
                    TODAY
                  </span>
                </div>
              )}

              {stages.map(stage => {
                let leftOffset = 0
                let barWidth = 0
                let hasDates = false

                if (stage.start_date && stage.end_date) {
                  try {
                    const sDate = new Date(stage.start_date)
                    const eDate = new Date(stage.end_date)
                    if (!isNaN(sDate.getTime()) && !isNaN(eDate.getTime())) {
                      const diffStart = differenceInDays(sDate, startDate)
                      const diffDays = Math.max(1, differenceInDays(eDate, sDate) + 1)
                      leftOffset = diffStart * DAY_WIDTH
                      barWidth = diffDays * DAY_WIDTH
                      hasDates = true
                    }
                  } catch (_) {}
                }

                return (
                  <div key={stage.id} className="h-14 relative flex items-center">
                    {/* Background Grid Cells */}
                    <div className="absolute inset-0 flex pointer-events-none">
                      {days.map((_, i) => (
                        <div key={i} style={{ width: DAY_WIDTH }} className="h-full border-r border-slate-800/30" />
                      ))}
                    </div>

                    {/* Stage Bar */}
                    {hasDates ? (
                      <div
                        onClick={() => setEditingStage(stage)}
                        style={{ left: `${leftOffset}px`, width: `${barWidth}px` }}
                        className="absolute h-8 rounded-xl bg-gradient-to-r from-primary/90 to-primary/70 border border-primary/50 text-primary-foreground text-xs font-semibold px-3 flex items-center justify-between cursor-pointer shadow-md hover:brightness-110 transition-all overflow-hidden group"
                      >
                        <span className="truncate mr-2 drop-shadow-sm">{stage.stage_name}</span>
                        <span className="font-mono text-[10px] font-bold shrink-0">{stage.progress || 0}%</span>
                        {/* Progress fill */}
                        <div
                          className="absolute bottom-0 left-0 top-0 bg-white/20 pointer-events-none"
                          style={{ width: `${stage.progress || 0}%` }}
                        />
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setEditingStage(stage)}
                        className="ml-6 px-3 py-1 rounded-lg border border-dashed border-slate-700 text-muted-foreground hover:text-foreground text-xs hover:border-primary transition-all flex items-center gap-1.5"
                      >
                        <Clock className="h-3 w-3 text-primary" /> Click to set start/end dates
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      {/* ── STAGE DATE & PROGRESS EDIT DIALOG ── */}
      {editingStage && (
        <div
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setEditingStage(null)}
        >
          <div
            className="bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4 text-foreground animate-in zoom-in-95 duration-200"
            onClick={e => e.stopPropagation()}
          >
            <div className="border-b border-slate-800 pb-3">
              <h3 className="font-bold text-base">{editingStage.stage_name}</h3>
              <p className="text-xs text-muted-foreground">{editingStage.role_name} • {editingStage.total_hours || 0} Estimated Hours</p>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-muted-foreground mb-1 block">Start Date</Label>
                  <Input
                    type="date"
                    value={editingStage.start_date || ""}
                    onChange={e => setEditingStage({ ...editingStage, start_date: e.target.value })}
                    className="h-9 bg-slate-950 border-slate-800 text-xs"
                  />
                </div>
                <div>
                  <Label className="text-muted-foreground mb-1 block">End Date</Label>
                  <Input
                    type="date"
                    value={editingStage.end_date || ""}
                    onChange={e => setEditingStage({ ...editingStage, end_date: e.target.value })}
                    className="h-9 bg-slate-950 border-slate-800 text-xs"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <Label className="text-muted-foreground">Stage Progress: {editingStage.progress || 0}%</Label>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={editingStage.progress || 0}
                  onChange={e => setEditingStage({ ...editingStage, progress: Number(e.target.value) })}
                  className="w-full accent-primary"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <Button variant="ghost" size="sm" onClick={() => setEditingStage(null)}>
                Cancel
              </Button>
              <Button
                size="sm"
                disabled={!!saving}
                onClick={() => handleUpdate(editingStage.id, editingStage)}
                className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
              >
                {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : <CheckCircle2 className="h-3.5 w-3.5 mr-1" />}
                Save Schedule
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
