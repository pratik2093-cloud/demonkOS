"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Play, Square, Loader2, Clock, CheckCircle2 } from "lucide-react"
import { cn } from "@/lib/utils"

interface Project { id: string; name: string; service_type: string }
interface Task    { id: string; name: string; stage_id: string | null; stage_name?: string }
interface SubTask { id: string; name: string; task_id: string }

interface Props {
  projects: Project[]
  currentUserId: string
  currentUserName: string
  preselectedProjectId: string | null
}

export function TimelogFormClient({ projects, currentUserId, currentUserName, preselectedProjectId }: Props) {
  const [projectId, setProjectId]   = useState(preselectedProjectId ?? "")
  const [taskId, setTaskId]         = useState("")
  const [subTaskId, setSubTaskId]   = useState("")
  const [date, setDate]             = useState(() => new Date().toISOString().split("T")[0])
  const [hours, setHours]           = useState("")
  const [notes, setNotes]           = useState("")
  const [isBillable, setIsBillable] = useState(true)

  const [tasks, setTasks]       = useState<Task[]>([])
  const [subtasks, setSubtasks] = useState<SubTask[]>([])
  const [loadingTasks, setLoadingTasks]     = useState(false)
  const [loadingSubtasks, setLoadingSubtasks] = useState(false)

  const [timerRunning, setTimerRunning] = useState(false)
  const [timerSeconds, setTimerSeconds] = useState(0)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const [saving, setSaving]   = useState(false)
  const [saved, setSaved]     = useState(false)
  const [error, setError]     = useState("")

  // Load tasks when project changes
  useEffect(() => {
    let cancelled = false
    if (!projectId) {
      queueMicrotask(() => {
        if (cancelled) return
        setTasks([]); setTaskId(""); setSubtasks([]); setSubTaskId("")
      })
      return () => { cancelled = true }
    }
    queueMicrotask(() => { if (!cancelled) setLoadingTasks(true) })
    fetch(`/api/tasks?projectId=${projectId}`)
      .then(r => r.json())
      .then(data => {
        if (cancelled) return
        setTasks(Array.isArray(data) ? data : []); setTaskId(""); setSubtasks([]); setSubTaskId("")
      })
      .finally(() => { if (!cancelled) setLoadingTasks(false) })
    return () => { cancelled = true }
  }, [projectId])

  // Load subtasks when task changes
  useEffect(() => {
    let cancelled = false
    if (!taskId) {
      queueMicrotask(() => {
        if (cancelled) return
        setSubtasks([]); setSubTaskId("")
      })
      return () => { cancelled = true }
    }
    queueMicrotask(() => { if (!cancelled) setLoadingSubtasks(true) })
    fetch(`/api/subtasks?taskId=${taskId}`)
      .then(r => r.json())
      .then(data => {
        if (cancelled) return
        setSubtasks(Array.isArray(data) ? data : []); setSubTaskId("")
      })
      .finally(() => { if (!cancelled) setLoadingSubtasks(false) })
    return () => { cancelled = true }
  }, [taskId])

  // Timer
  useEffect(() => {
    if (timerRunning) {
      timerRef.current = setInterval(() => setTimerSeconds(s => s + 1), 1000)
    } else {
      if (timerRef.current) clearInterval(timerRef.current)
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  }, [timerRunning])

  const timerSecondsRef = useRef(0)

  // Keep ref in sync with state
  useEffect(() => { timerSecondsRef.current = timerSeconds }, [timerSeconds])

  const toggleTimer = () => {
    if (timerRunning) {
      setTimerRunning(false)
      const hrs = timerSeconds / 3600
      setHours(hrs > 0 ? Math.max(0.01, hrs).toFixed(2) : "0.00")
      setTimerSeconds(0)
      timerSecondsRef.current = 0
    } else {
      setTimerSeconds(0)
      timerSecondsRef.current = 0
      setTimerRunning(true)
    }
  }

  const formatTimer = (secs: number) => {
    const h = Math.floor(secs / 3600)
    const m = Math.floor((secs % 3600) / 60)
    const s = secs % 60
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
  }

  const submit = async () => {
    setError("")
    let finalHours = hours
    if (timerRunning) {
      finalHours = timerSeconds > 0 ? Math.max(0.01, timerSeconds / 3600).toFixed(2) : "0.00"
      setTimerRunning(false)
      setHours(finalHours)
    }

    if (!projectId) { setError("Please select a project"); return }
    if (!finalHours || parseFloat(finalHours) <= 0) { setError("Please enter valid hours"); return }
    if (!date) { setError("Please select a date"); return }

    setSaving(true)
    const res = await fetch("/api/timelogs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ projectId, taskId: taskId || null, subTaskId: subTaskId || null, date, hoursLogged: parseFloat(finalHours), notes, isBillable }),
    })
    const data = await res.json()
    setSaving(false)

    if (!res.ok) { setError(data.error ?? "Failed to save"); return }

    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
    setHours(""); setNotes(""); setTaskId(""); setSubTaskId(""); setTimerSeconds(0); setTimerRunning(false)
    window.dispatchEvent(new CustomEvent("timelog-added"))
  }

  // Group tasks by stage
  const groupedTasks = tasks.reduce<Record<string, Task[]>>((acc, t) => {
    const key = (t as any).project_stages?.stage_name ?? "Other"
    if (!acc[key]) acc[key] = []
    acc[key].push(t)
    return acc
  }, {})

  return (
    <Card className="glass border-border/40 sticky top-6">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Clock className="h-4 w-4 text-primary" /> Log Time
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Project */}
        <div>
          <label className="text-xs font-medium text-muted-foreground mb-1 block">Project *</label>
          <select value={projectId} onChange={e => setProjectId(e.target.value)}
            className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary">
            <option value="">Select project…</option>
            {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>

        {/* Task */}
        <div>
          <label className="text-xs font-medium text-muted-foreground mb-1 block">Task (optional)</label>
          <select value={taskId} onChange={e => setTaskId(e.target.value)} disabled={!projectId || loadingTasks}
            className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-50">
            <option value="">{loadingTasks ? "Loading…" : "Select task…"}</option>
            {Object.entries(groupedTasks).map(([stage, stageTasks]) => (
              <optgroup key={stage} label={stage}>
                {stageTasks.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
              </optgroup>
            ))}
          </select>
        </div>

        {/* Sub-Task */}
        <div>
          <label className="text-xs font-medium text-muted-foreground mb-1 block">Sub-Task (optional)</label>
          <select value={subTaskId} onChange={e => setSubTaskId(e.target.value)} disabled={!taskId || loadingSubtasks}
            className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-50">
            <option value="">{loadingSubtasks ? "Loading…" : "Select sub-task…"}</option>
            {subtasks.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>

        {/* Date */}
        <div>
          <label className="text-xs font-medium text-muted-foreground mb-1 block">Date *</label>
          <Input type="date" value={date} onChange={e => setDate(e.target.value)} className="text-sm" />
        </div>

        {/* Timer + Hours */}
        <div>
          <label className="text-xs font-medium text-muted-foreground mb-1 block">Hours *</label>
          <div className="flex gap-2">
            <Input
              type="number" min="0.1" max="24" step="0.25"
              placeholder="e.g. 2.5"
              value={hours}
              onChange={e => setHours(e.target.value)}
              className="text-sm font-mono"
            />
            <Button
              type="button"
              variant={timerRunning ? "destructive" : "outline"}
              size="sm"
              onClick={toggleTimer}
              className="shrink-0 gap-1"
            >
              {timerRunning ? <><Square className="h-3 w-3" /> {formatTimer(timerSeconds)}</> : <><Play className="h-3 w-3" /> Start</>}
            </Button>
          </div>
          {timerRunning && (
            <p className="text-xs text-[hsl(38_92%_50%)] mt-1 animate-pulse">⏱ Timer running — click Stop to fill hours</p>
          )}
        </div>

        {/* Notes */}
        <div>
          <label className="text-xs font-medium text-muted-foreground mb-1 block">Notes</label>
          <textarea value={notes} onChange={e => setNotes(e.target.value)}
            placeholder="What did you work on?"
            rows={2}
            className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm resize-none focus:outline-none focus:ring-1 focus:ring-primary" />
        </div>

        {/* Billable */}
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={isBillable} onChange={e => setIsBillable(e.target.checked)}
            className="rounded border-border" />
          <span className="text-xs text-muted-foreground">Billable hours</span>
        </label>

        {/* Error */}
        {error && <p className="text-xs text-[hsl(0_84%_60%)]">{error}</p>}

        {/* Submit */}
        <Button onClick={submit} disabled={saving} className="w-full">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : saved ? <><CheckCircle2 className="h-4 w-4" /> Saved!</> : "Log Time"}
        </Button>
      </CardContent>
    </Card>
  )
}
