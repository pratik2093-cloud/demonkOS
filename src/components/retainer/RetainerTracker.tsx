"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { formatINR } from "@/lib/pricing"
import { Calendar, Clock, Plus, CheckCircle, AlertTriangle, ArrowUpRight, Check } from "lucide-react"
import { cn } from "@/lib/utils"

export interface RetainerMonth {
  id: string
  project_id: string
  month: string
  hours_allocated: number
  hours_used: number
  rollover_hours: number
  invoiced: boolean
  notes: string | null
  actual_logged_hours?: number
}

interface RetainerTrackerProps {
  projectId: string
  project: {
    id: string
    name: string
    project_type: string
    quoted_price: number
    status: string
  }
  initialMonths: RetainerMonth[]
  role: string
}

export function RetainerTracker({
  projectId,
  project,
  initialMonths,
  role,
}: RetainerTrackerProps) {
  const router = useRouter()
  const canEdit = ["DIRECTOR", "PM"].includes(role)

  const [months, setMonths] = useState<RetainerMonth[]>(initialMonths)
  const [projectType, setProjectType] = useState(project.project_type || "PROJECT")

  const [prevInitialMonths, setPrevInitialMonths] = useState(initialMonths)
  if (prevInitialMonths !== initialMonths) {
    setPrevInitialMonths(initialMonths)
    setMonths(initialMonths)
  }

  // New month modal/form state
  const [showAddForm, setShowAddForm] = useState(false)
  const currentYM = new Date().toISOString().slice(0, 7)
  const [newMonth, setNewMonth] = useState(currentYM)
  const [allocatedHours, setAllocatedHours] = useState("40")
  const [rolloverHours, setRolloverHours] = useState("0")
  const [notes, setNotes] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleTypeChange = async (type: string) => {
    setProjectType(type)
    await fetch(`/api/retainer/${projectId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ projectType: type }),
    })
    router.refresh()
  }

  const handleSaveMonth = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      const res = await fetch(`/api/retainer/${projectId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          month: newMonth,
          hoursAllocated: parseFloat(allocatedHours) || 0,
          rolloverHours: parseFloat(rolloverHours) || 0,
          notes,
        }),
      })

      if (res.ok) {
        const saved = await res.json()
        setMonths(prev => {
          const exists = prev.find(m => m.month === newMonth)
          if (exists) {
            return prev.map(m => m.month === newMonth ? { ...saved, actual_logged_hours: exists.actual_logged_hours } : m)
          }
          return [saved, ...prev]
        })
        setShowAddForm(false)
        router.refresh()
      }
    } catch (err) {
      console.error("Failed to save retainer month", err)
    } finally {
      setIsSubmitting(false)
    }
  }

  const toggleInvoiced = async (month: RetainerMonth) => {
    const nextInvoiced = !month.invoiced
    setMonths(prev => prev.map(m => m.id === month.id ? { ...m, invoiced: nextInvoiced } : m))
    await fetch(`/api/retainer/${projectId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        month: month.month,
        invoiced: nextInvoiced,
      }),
    })
  }

  // Aggregate stats
  const totalAllocated = months.reduce((s, m) => s + Number(m.hours_allocated) + Number(m.rollover_hours), 0)
  const totalLogged = months.reduce((s, m) => s + (m.actual_logged_hours ?? Number(m.hours_used)), 0)

  return (
    <div className="space-y-6">
      {/* Top Banner & Project Type Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Retainer & Maintenance Tracker</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Track monthly billable allowances, hours burn-down, and rollover hours
          </p>
        </div>

        <div className="flex items-center gap-2">
          {canEdit && (
            <div className="flex items-center gap-1 bg-muted/40 p-1 rounded-lg border border-border/50 text-xs">
              <span className="px-2 text-muted-foreground font-medium">Type:</span>
              {["PROJECT", "RETAINER", "MAINTENANCE"].map(t => (
                <button
                  key={t}
                  onClick={() => handleTypeChange(t)}
                  className={cn(
                    "px-2.5 py-1 rounded-md font-semibold transition-all",
                    projectType === t
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
          )}

          {canEdit && (
            <Button onClick={() => setShowAddForm(prev => !prev)} className="flex items-center gap-1.5">
              <Plus className="h-4 w-4" />
              Add Month
            </Button>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="glass border-border/40">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground font-medium">Retainer Type</CardTitle>
          </CardHeader>
          <CardContent>
            <Badge variant="orange" className="text-sm font-bold px-2 py-0.5">
              {projectType}
            </Badge>
          </CardContent>
        </Card>

        <Card className="glass border-border/40">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground font-medium">Monthly Retainer Value</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold font-mono text-primary">
              {formatINR(Number(project.quoted_price || 0))}
            </div>
          </CardContent>
        </Card>

        <Card className="glass border-border/40">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground font-medium">Total Cumulative Hours</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold font-mono text-foreground">
              {totalAllocated.toFixed(1)} hrs
            </div>
          </CardContent>
        </Card>

        <Card className="glass border-border/40">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground font-medium">Total Logged So Far</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold font-mono text-[hsl(142_71%_45%)]">
              {totalLogged.toFixed(1)} hrs
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Add Month Modal / Form */}
      {showAddForm && (
        <Card className="border-primary/40 bg-card/90 shadow-xl animate-in fade-in duration-200">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Calendar className="h-4 w-4 text-primary" />
              Configure Monthly Retainer Allowance
            </CardTitle>
            <CardDescription>Specify the monthly hours allowance and any rollover from previous cycles</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveMonth} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="month">Month (YYYY-MM)</Label>
                  <Input
                    id="month"
                    type="month"
                    value={newMonth}
                    onChange={e => setNewMonth(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="allocatedHours">Allocated Hours</Label>
                  <Input
                    id="allocatedHours"
                    type="number"
                    step="0.5"
                    value={allocatedHours}
                    onChange={e => setAllocatedHours(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="rolloverHours">Rollover Hours</Label>
                  <Input
                    id="rolloverHours"
                    type="number"
                    step="0.5"
                    value={rolloverHours}
                    onChange={e => setRolloverHours(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="notes">Notes</Label>
                <Input
                  id="notes"
                  placeholder="e.g. Standard monthly 40h retainer with SEO & UI updates"
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="ghost" onClick={() => setShowAddForm(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? "Saving..." : "Save Month"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Monthly Burn-down Cards */}
      <div className="space-y-4">
        <h2 className="text-base font-semibold">Monthly Retainer Periods</h2>

        {months.length === 0 ? (
          <Card className="p-12 text-center text-muted-foreground text-sm">
            <Clock className="h-8 w-8 mx-auto mb-2 text-muted-foreground/50" />
            No retainer months configured yet. Click &quot;Add Month&quot; above to set your first monthly allowance.
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {months.map(m => {
              const allocated = Number(m.hours_allocated || 0)
              const rollover = Number(m.rollover_hours || 0)
              const totalCap = allocated + rollover
              const logged = m.actual_logged_hours ?? Number(m.hours_used || 0)
              const remaining = Math.max(0, totalCap - logged)
              const burnPct = totalCap > 0 ? Math.min(100, Math.round((logged / totalCap) * 100)) : 0
              const isOver = logged > totalCap

              return (
                <Card key={m.id} className="glass border-border/50 hover:border-border transition-colors">
                  <CardHeader className="pb-3 flex flex-row items-center justify-between space-y-0">
                    <div>
                      <CardTitle className="text-base font-semibold flex items-center gap-2">
                        {m.month}
                        {m.invoiced && (
                          <Badge variant="success" className="text-[10px] px-1.5 py-0 h-4">
                            Invoiced
                          </Badge>
                        )}
                      </CardTitle>
                      <CardDescription className="text-xs mt-0.5">
                        Base: {allocated}h {rollover > 0 ? `+ ${rollover}h rollover` : ""} = Total: {totalCap}h
                      </CardDescription>
                    </div>

                    {canEdit && (
                      <Button
                        size="sm"
                        variant={m.invoiced ? "outline" : "secondary"}
                        onClick={() => toggleInvoiced(m)}
                        className="h-7 text-xs flex items-center gap-1"
                      >
                        {m.invoiced ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-400" />
                            Invoiced
                          </>
                        ) : (
                          "Mark Invoiced"
                        )}
                      </Button>
                    )}
                  </CardHeader>

                  <CardContent className="space-y-3">
                    {/* Burn-down bar */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs font-mono">
                        <span className={cn("font-bold", isOver ? "text-destructive" : burnPct > 80 ? "text-amber-400" : "text-primary")}>
                          {logged.toFixed(1)} hrs used ({burnPct}%)
                        </span>
                        <span className="text-muted-foreground font-semibold">
                          {isOver ? `+${(logged - totalCap).toFixed(1)}h Overage` : `${remaining.toFixed(1)}h Remaining`}
                        </span>
                      </div>
                      <div className="w-full bg-muted/60 h-2.5 rounded-full overflow-hidden">
                        <div
                          className={cn(
                            "h-full transition-all duration-300 rounded-full",
                            isOver ? "bg-destructive" : burnPct > 80 ? "bg-amber-400" : "bg-primary"
                          )}
                          style={{ width: `${burnPct}%` }}
                        />
                      </div>
                    </div>

                    {m.notes && (
                      <p className="text-xs text-muted-foreground italic border-t border-border/30 pt-2">
                        &quot;{m.notes}&quot;
                      </p>
                    )}
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
