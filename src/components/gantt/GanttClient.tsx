"use client"

import { useState, useMemo } from "react"
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { format, addDays, differenceInDays, eachDayOfInterval } from "date-fns"

interface Stage {
  id: string
  stage_name: string
  role_name: string
  sort_order: number
  start_date: string | null
  end_date: string | null
  progress: number
  stage_cost: number
  total_hours: number
}

interface Props {
  projectId: string
  stages: Stage[]
  projectName: string
  role: string
}

const formatINR = (n: number) => '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 0 })

export function GanttClient({ projectId, stages: initialStages, projectName, role }: Props) {
  const [stages, setStages] = useState<Stage[]>(initialStages)
  const [saving, setSaving] = useState<string | null>(null)
  
  const DAY_WIDTH = 30 // pixels per day

  // Calculate global date range
  const { startDate, endDate, days, totalDays, totalCost, overallProgress } = useMemo(() => {
    let minDate = new Date()
    let maxDate = addDays(new Date(), 30)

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
        const sd = new Date(s.start_date)
        if (sd < minDate) minDate = sd
      }
      if (s.end_date) {
        const ed = new Date(s.end_date)
        if (ed > maxDate) maxDate = ed
      }
    })

    // Pad dates
    minDate = addDays(minDate, -7)
    maxDate = addDays(maxDate, 14)

    const ds = eachDayOfInterval({ start: minDate, end: maxDate })
    const prog = stagesWithCost > 0 ? Math.round(totalProg / stagesWithCost) : 0

    return {
      startDate: minDate,
      endDate: maxDate,
      days: ds,
      totalDays: ds.length,
      totalCost: tc,
      overallProgress: prog
    }
  }, [stages])

  const handleUpdate = async (stageId: string, updates: Partial<Stage>) => {
    setSaving(stageId)
    try {
      const res = await fetch(`/api/projects/${projectId}/stages`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stageId, ...updates, startDate: updates.start_date, endDate: updates.end_date })
      })
      if (!res.ok) throw new Error('Failed to update stage')
      const updated = await res.json()
      setStages(prev => prev.map(s => s.id === stageId ? { ...s, ...updated } : s))
    } catch (e) {
      console.error(e)
    } finally {
      setSaving(null)
    }
  }

  // Today marker
  const today = new Date()
  const todayOffset = differenceInDays(today, startDate) * DAY_WIDTH

  return (
    <div className="flex flex-col border border-border/50 rounded-xl bg-card overflow-hidden shadow-sm">
      <div className="flex flex-1 overflow-hidden h-[600px]">
        {/* Left Panel */}
        <div className="w-[320px] flex-shrink-0 border-r border-border/50 flex flex-col bg-muted/20 z-10">
          <div className="h-16 flex items-center px-4 border-b border-border/50 text-sm font-semibold text-muted-foreground bg-card">
            <div className="flex-1">Stage</div>
            <div className="w-16 text-right">Hours</div>
            <div className="w-24 text-right">Cost</div>
          </div>
          <div className="flex-1 overflow-y-auto overflow-x-hidden">
            {stages.map(stage => (
              <div key={stage.id} className="h-14 flex items-center px-4 border-b border-border/50 hover:bg-muted/30 transition-colors">
                <div className="flex-1 truncate pr-2">
                  <div className="font-medium text-sm truncate">{stage.stage_name}</div>
                  <div className="text-xs text-muted-foreground truncate">{stage.role_name}</div>
                </div>
                <div className="w-16 text-right text-sm text-muted-foreground">{stage.total_hours || 0}</div>
                <div className="w-24 text-right text-sm">{formatINR(stage.stage_cost || 0)}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Panel (Gantt) */}
        <div className="flex-1 overflow-auto relative bg-card">
          {/* Header */}
          <div className="h-16 border-b border-border/50 flex flex-col sticky top-0 bg-card z-20 w-fit">
            <div className="flex flex-1">
              {/* Months */}
              {(() => {
                let currentMonth = -1
                let monthDays = 0
                const months = []
                days.forEach((day, i) => {
                  if (day.getMonth() !== currentMonth) {
                    if (currentMonth !== -1) {
                      months.push(<div key={`m-${i}`} className="border-r border-border/50 px-2 py-1 text-xs font-medium text-muted-foreground border-b flex-shrink-0" style={{ width: monthDays * DAY_WIDTH }}>{format(days[i-1], 'MMMM yyyy')}</div>)
                    }
                    currentMonth = day.getMonth()
                    monthDays = 1
                  } else {
                    monthDays++
                  }
                })
                if (monthDays > 0) {
                  months.push(<div key={`m-last`} className="border-r border-border/50 px-2 py-1 text-xs font-medium text-muted-foreground border-b flex-shrink-0" style={{ width: monthDays * DAY_WIDTH }}>{format(days[days.length - 1], 'MMMM yyyy')}</div>)
                }
                return months
              })()}
            </div>
            <div className="flex flex-1">
              {days.map((day, i) => (
                <div key={i} className="flex-shrink-0 border-r border-border/50 flex items-center justify-center text-[10px] text-muted-foreground" style={{ width: DAY_WIDTH }}>
                  {format(day, 'd')}
                </div>
              ))}
            </div>
          </div>

          {/* Grid & Bars */}
          <div className="relative w-fit">
            {/* Background Grid */}
            <div className="absolute inset-0 flex pointer-events-none">
              {days.map((_, i) => (
                <div key={i} className="border-r border-border/20 flex-shrink-0 h-full" style={{ width: DAY_WIDTH }} />
              ))}
            </div>

            {/* Today Line */}
            {today >= startDate && today <= endDate && (
              <div 
                className="absolute top-0 bottom-0 border-l-2 border-red-500/50 border-dashed z-10 pointer-events-none"
                style={{ left: todayOffset + (DAY_WIDTH/2) }}
              />
            )}

            {/* Stages */}
            <div className="flex flex-col relative z-20">
              {stages.map(stage => {
                const sDate = stage.start_date ? new Date(stage.start_date) : null
                const eDate = stage.end_date ? new Date(stage.end_date) : null
                const hasDates = sDate && eDate

                let left = 0
                let width = 100 // default for placeholder

                if (hasDates) {
                  left = differenceInDays(sDate, startDate) * DAY_WIDTH
                  width = (differenceInDays(eDate, sDate) + 1) * DAY_WIDTH // inclusive
                } else {
                  // Put placeholder in middle somewhere
                  left = DAY_WIDTH * 14
                  width = DAY_WIDTH * 5
                }

                return (
                  <div key={stage.id} className="h-14 border-b border-border/50 relative group flex items-center w-full min-w-max">
                    <div 
                      className="absolute left-0 top-1/2 -translate-y-1/2 h-8 px-1"
                      style={{ transform: `translate(${Math.max(0, left)}px, -50%)`, width: Math.max(width, DAY_WIDTH * 2) }}
                    >
                      <Dialog>
                        <DialogTrigger asChild>
                          <button className={cn(
                            "w-full h-full rounded-md relative overflow-hidden transition-all text-left group/btn shadow-sm",
                            hasDates ? "bg-gradient-to-r from-primary/80 to-primary/60 border border-primary/20 hover:from-primary hover:to-primary/80" : "bg-muted border border-dashed border-border/80 hover:border-primary/50 flex items-center justify-center"
                          )}>
                            {hasDates ? (
                              <>
                                <div className="absolute left-0 top-0 bottom-0 bg-white/20 transition-all" style={{ width: `${stage.progress || 0}%` }} />
                                <div className="absolute inset-0 px-2 flex items-center justify-between text-xs font-medium text-primary-foreground drop-shadow-sm">
                                  <span className="truncate pr-2">{stage.stage_name}</span>
                                  {width > 120 && <span>{stage.progress || 0}%</span>}
                                </div>
                              </>
                            ) : (
                              <span className="text-xs text-muted-foreground font-medium group-hover/btn:text-foreground transition-colors">Set Dates</span>
                            )}
                          </button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-md">
                          <StageEditor 
                            stage={stage} 
                            onSave={(updates) => handleUpdate(stage.id, updates)} 
                            saving={saving === stage.id} 
                          />
                        </DialogContent>
                      </Dialog>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Footer Summary */}
      <div className="h-12 border-t border-border/50 bg-muted/30 flex items-center px-4 gap-6 text-sm">
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground">Total Span:</span>
          <span className="font-medium">{totalDays} days</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground">Total Budget:</span>
          <span className="font-medium">{formatINR(totalCost)}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground">Overall Progress:</span>
          <div className="w-32 h-2.5 bg-muted rounded-full overflow-hidden flex items-center relative">
            <div className="absolute top-0 bottom-0 left-0 bg-primary" style={{ width: `${overallProgress}%` }} />
          </div>
          <span className="font-medium">{overallProgress}%</span>
        </div>
      </div>
    </div>
  )
}

function StageEditor({ stage, onSave, saving }: { stage: Stage, onSave: (u: Partial<Stage>) => void, saving: boolean }) {
  const [sd, setSd] = useState(stage.start_date ? stage.start_date.split('T')[0] : '')
  const [ed, setEd] = useState(stage.end_date ? stage.end_date.split('T')[0] : '')
  const [prog, setProg] = useState([stage.progress || 0])

  return (
    <div className="space-y-4">
      <div>
        <h4 className="font-medium leading-none mb-1">{stage.stage_name}</h4>
        <p className="text-sm text-muted-foreground">Update timeline & progress</p>
      </div>
      <div className="grid gap-3">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="sd">Start Date</Label>
            <Input id="sd" type="date" value={sd} onChange={e => setSd(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ed">End Date</Label>
            <Input id="ed" type="date" value={ed} onChange={e => setEd(e.target.value)} />
          </div>
        </div>
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <Label>Progress</Label>
            <span className="text-sm text-muted-foreground">{prog[0]}%</span>
          </div>
          <input type="range" min="0" max="100" step="1" value={prog[0]} onChange={(e) => setProg([parseInt(e.target.value)])} className="w-full accent-primary" />
        </div>
      </div>
      <Button 
        className="w-full" 
        onClick={() => onSave({ 
          start_date: sd || null, 
          end_date: ed || null, 
          progress: prog[0] 
        })}
        disabled={saving}
      >
        {saving ? 'Saving...' : 'Save Changes'}
      </Button>
    </div>
  )
}
