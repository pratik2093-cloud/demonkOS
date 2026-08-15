"use client"

import { useState, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import {
  ChevronDown, ChevronRight, Plus, Clock, AlertTriangle,
  CheckSquare, Square, Loader2, Trash2, User
} from "lucide-react"
import { cn } from "@/lib/utils"

// ── Types ──────────────────────────────────────────────────────
interface Stage   { id: string; stage_name: string; role_name: string; hrs_per_person: number; num_people: number; hourly_rate: number }
interface Task    { id: string; stage_id: string | null; name: string; status: string; assigned_to: string | null; estimated_hours: number; start_date?: string; due_date?: string }
interface SubTask { id: string; task_id: string; name: string; status: string; assigned_to: string | null; estimated_hours: number; priority: string }
interface MicroTask { id: string; subtask_id: string; name: string; is_done: boolean }
interface Timelog  { task_id: string | null; sub_task_id?: string | null; hours_logged: number }
interface Member   { id: string; name: string; role: string }

interface Props {
  projectId: string
  stages: Stage[]
  initialTasks: Task[]
  initialSubtasks: SubTask[]
  initialMicrotasks: MicroTask[]
  timelogs: Timelog[]
  members: Member[]
  role: string
  currentUserId: string
}

const STATUS_OPTS = ["NOT_STARTED", "IN_PROGRESS", "IN_REVIEW", "BLOCKED", "DONE"]
const PRIORITY_OPTS = ["P1", "P2", "P3", "P4"]

const STATUS_COLORS: Record<string, string> = {
  NOT_STARTED: "secondary", IN_PROGRESS: "info", IN_REVIEW: "warning",
  BLOCKED: "danger", DONE: "success",
}

const PRIORITY_COLORS: Record<string, string> = {
  P1: "danger", P2: "warning", P3: "secondary", P4: "secondary",
}

// ── Variance badge ────────────────────────────────────────────
function VarianceBadge({ estimated, logged }: { estimated: number; logged: number }) {
  if (!logged) return <span className="text-xs text-muted-foreground">—</span>
  const pct = estimated > 0 ? ((logged - estimated) / estimated) * 100 : 0
  const color = Math.abs(pct) <= 10 ? "text-[hsl(142_71%_45%)]" : pct <= 20 ? "text-[hsl(38_92%_50%)]" : "text-[hsl(0_84%_60%)]"
  const sign = pct > 0 ? "+" : ""
  return <span className={cn("text-xs font-mono font-semibold", color)}>{sign}{pct.toFixed(0)}%</span>
}

// ── Hours rollup ──────────────────────────────────────────────
function computeLoggedForTask(taskId: string, timelogs: Timelog[]) {
  return timelogs.filter(t => t.task_id === taskId).reduce((s, t) => s + Number(t.hours_logged), 0)
}
function computeLoggedForSubTask(subTaskId: string, timelogs: Timelog[]) {
  return timelogs.filter(t => t.sub_task_id === subTaskId).reduce((s, t) => s + Number(t.hours_logged), 0)
}

// ── Main Component ────────────────────────────────────────────
export function TaskTreeClient({ projectId, stages, initialTasks, initialSubtasks, initialMicrotasks, timelogs: initTimelogs, members, role, currentUserId }: Props) {
  const [tasks, setTasks] = useState<Task[]>(initialTasks)
  const [subtasks, setSubtasks] = useState<SubTask[]>(initialSubtasks)
  const [microtasks, setMicrotasks] = useState<MicroTask[]>(initialMicrotasks)
  const [expandedTasks, setExpandedTasks] = useState<Set<string>>(new Set())
  const [expandedSubtasks, setExpandedSubtasks] = useState<Set<string>>(new Set())
  const [addingTask, setAddingTask] = useState<string | null>(null) // stageId
  const [addingSubtask, setAddingSubtask] = useState<string | null>(null) // taskId
  const [addingMicrotask, setAddingMicrotask] = useState<string | null>(null) // subtaskId
  const [newTaskName, setNewTaskName] = useState("")
  const [newSubtaskName, setNewSubtaskName] = useState("")
  const [newMicrotaskName, setNewMicrotaskName] = useState("")
  const [saving, setSaving] = useState(false)
  const canEdit   = true   // all roles can add tasks, subtasks, microtasks
  const canDelete  = ["DIRECTOR", "PM"].includes(role) // only PM+ can delete

  // ── Task CRUD ────────────────────────────────────────────────
  const addTask = async (stageId: string) => {
    if (!newTaskName.trim()) return
    setSaving(true)
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ projectId, stageId, name: newTaskName.trim(), estimatedHours: 1 }),
    })
    const data = await res.json()
    if (!res.ok) {
      console.error("addTask error:", data.error)
      alert(`Failed to add task: ${data.error ?? res.status}`)
      setSaving(false)
      return
    }
    if (data.id) {
      setTasks(prev => [...prev, { id: data.id, stage_id: stageId, name: newTaskName.trim(), status: "NOT_STARTED", assigned_to: null, estimated_hours: 1 }])
      setExpandedTasks(prev => new Set([...prev, data.id]))
    }
    setNewTaskName(""); setAddingTask(null); setSaving(false)
  }

  const updateTaskStatus = async (taskId: string, status: string) => {
    await fetch(`/api/tasks/${taskId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) })
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status } : t))
  }

  const deleteTask = async (taskId: string) => {
    await fetch(`/api/tasks/${taskId}`, { method: "DELETE" })
    setTasks(prev => prev.filter(t => t.id !== taskId))
    setSubtasks(prev => prev.filter(s => s.task_id !== taskId))
  }

  // ── Subtask CRUD ─────────────────────────────────────────────
  const addSubtask = async (taskId: string) => {
    if (!newSubtaskName.trim()) return
    setSaving(true)
    const res = await fetch("/api/subtasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ taskId, projectId, name: newSubtaskName.trim(), estimatedHours: 0.5 }),
    })
    const data = await res.json()
    if (!res.ok) { console.error("addSubtask error:", data.error); setSaving(false); return }
    if (data.id) {
      setSubtasks(prev => [...prev, { id: data.id, task_id: taskId, name: newSubtaskName.trim(), status: "TODO", assigned_to: null, estimated_hours: 0.5, priority: "" }])
      setExpandedSubtasks(prev => new Set([...prev, data.id]))
    }
    setNewSubtaskName(""); setAddingSubtask(null); setSaving(false)
  }

  const updateSubtaskStatus = async (id: string, status: string) => {
    await fetch(`/api/subtasks/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) })
    setSubtasks(prev => prev.map(s => s.id === id ? { ...s, status } : s))
  }

  // ── Microtask CRUD ───────────────────────────────────────────
  const addMicrotask = async (subtaskId: string) => {
    if (!newMicrotaskName.trim()) return
    setSaving(true)
    const res = await fetch("/api/microtasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subtaskId, name: newMicrotaskName.trim() }),
    })
    const data = await res.json()
    if (!res.ok) { console.error("addMicrotask error:", data.error); setSaving(false); return }
    if (data.id) {
      setMicrotasks(prev => [...prev, { id: data.id, subtask_id: subtaskId, name: newMicrotaskName.trim(), is_done: false }])
    }
    setNewMicrotaskName(""); setAddingMicrotask(null); setSaving(false)
  }

  const toggleMicrotask = async (id: string, isDone: boolean) => {
    await fetch(`/api/microtasks/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ is_done: !isDone }) })
    setMicrotasks(prev => prev.map(m => m.id === id ? { ...m, is_done: !isDone } : m))
  }

  // ── Project-level totals ─────────────────────────────────────
  const estTotal = tasks.reduce((s, t) => s + Number(t.estimated_hours), 0)
  const loggedTotal = initTimelogs.reduce((s, t) => s + Number(t.hours_logged), 0)
  const stageEst = stages.reduce((s, st) => s + st.hrs_per_person * st.num_people, 0)

  return (
    <div className="space-y-4">
      {/* Project-level rollup */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "KPI Estimate", value: `${stageEst.toFixed(1)} hrs`, cls: "text-[hsl(217_91%_60%)]" },
          { label: "Task Estimate", value: `${estTotal.toFixed(1)} hrs`, cls: "text-[hsl(38_92%_50%)]" },
          { label: "Logged So Far", value: `${loggedTotal.toFixed(1)} hrs`, cls: loggedTotal > estTotal * 1.2 ? "text-[hsl(0_84%_60%)]" : "text-[hsl(142_71%_45%)]" },
        ].map(k => (
          <Card key={k.label} className="glass border-border/40">
            <CardContent className="p-3">
              <p className="text-xs text-muted-foreground">{k.label}</p>
              <p className={cn("text-lg font-mono font-bold", k.cls)}>{k.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Stages with tasks */}
      {stages.map(stage => {
        const stageTasks = tasks.filter(t => t.stage_id === stage.id)
        const stageLogged = stageTasks.reduce((s, t) => s + computeLoggedForTask(t.id, initTimelogs), 0)
        const stageEst = stage.hrs_per_person * stage.num_people

        return (
          <Card key={stage.id} className="border-border/40">
            <CardHeader className="py-3 px-4 flex flex-row items-center justify-between space-y-0 bg-muted/20 rounded-t-xl">
              <div className="flex items-center gap-3">
                <CardTitle className="text-sm font-semibold">{stage.stage_name}</CardTitle>
                <Badge variant="secondary" className="text-[10px]">{stage.role_name}</Badge>
                <span className="text-xs text-muted-foreground">{stageEst}h est · {stageLogged.toFixed(1)}h logged</span>
              </div>
              {canEdit && (
                <Button size="sm" variant="ghost" className="h-7 text-xs"
                  onClick={() => { setAddingTask(stage.id); setNewTaskName("") }}>
                  <Plus className="h-3 w-3" /> Task
                </Button>
              )}
            </CardHeader>
            <CardContent className="p-0">
              {stageTasks.length === 0 && addingTask !== stage.id && (
                <p className="text-xs text-muted-foreground text-center py-4">No tasks yet</p>
              )}

              {/* Add task input */}
              {addingTask === stage.id && (
                <div className="flex gap-2 px-4 py-2 border-b border-border/30">
                  <Input autoFocus value={newTaskName} onChange={e => setNewTaskName(e.target.value)}
                    placeholder="Task name…" className="h-7 text-sm"
                    onKeyDown={e => { if (e.key === "Enter") addTask(stage.id); if (e.key === "Escape") setAddingTask(null) }} />
                  <Button size="sm" className="h-7" onClick={() => addTask(stage.id)} disabled={saving}>
                    {saving ? <Loader2 className="h-3 w-3 animate-spin" /> : "Add"}
                  </Button>
                  <Button size="sm" variant="ghost" className="h-7" onClick={() => setAddingTask(null)}>✕</Button>
                </div>
              )}

              {/* Tasks */}
              {stageTasks.map(task => {
                const taskSubtasks = subtasks.filter(s => s.task_id === task.id)
                const taskLogged = computeLoggedForTask(task.id, initTimelogs)
                const isExpanded = expandedTasks.has(task.id)

                return (
                  <div key={task.id} className="border-b border-border/20 last:border-0">
                    {/* Task row */}
                    <div className="flex items-center gap-2 px-4 py-2 hover:bg-muted/10 group">
                      <button onClick={() => setExpandedTasks(prev => {
                        const s = new Set(prev); s.has(task.id) ? s.delete(task.id) : s.add(task.id); return s
                      })} className="text-muted-foreground hover:text-foreground">
                        {isExpanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                      </button>
                      <span className="flex-1 text-sm font-medium">{task.name}</span>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span className="font-mono">{task.estimated_hours}h est</span>
                        <span className="font-mono">{taskLogged.toFixed(1)}h logged</span>
                        <VarianceBadge estimated={Number(task.estimated_hours)} logged={taskLogged} />
                        <select value={task.status} onChange={e => updateTaskStatus(task.id, e.target.value)}
                          className="bg-transparent border border-border/40 rounded px-1 py-0.5 text-[10px] cursor-pointer">
                          {STATUS_OPTS.map(s => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
                        </select>
                        {canDelete && (
                          <button onClick={() => deleteTask(task.id)} className="opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-300 transition-opacity">
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                      {canEdit && (
                        <Button size="sm" variant="ghost" className="h-6 text-[10px] opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={() => { setAddingSubtask(task.id); setNewSubtaskName(""); setExpandedTasks(prev => new Set([...prev, task.id])) }}>
                          <Plus className="h-3 w-3" /> Sub-task
                        </Button>
                      )}
                    </div>

                    {/* Subtasks */}
                    {isExpanded && (
                      <div className="ml-6 border-l border-border/30 pl-2">
                        {addingSubtask === task.id && (
                          <div className="flex gap-2 px-2 py-1.5">
                            <Input autoFocus value={newSubtaskName} onChange={e => setNewSubtaskName(e.target.value)}
                              placeholder="Sub-task name…" className="h-7 text-xs"
                              onKeyDown={e => { if (e.key === "Enter") addSubtask(task.id); if (e.key === "Escape") setAddingSubtask(null) }} />
                            <Button size="sm" className="h-7 text-xs" onClick={() => addSubtask(task.id)} disabled={saving}>Add</Button>
                            <Button size="sm" variant="ghost" className="h-7" onClick={() => setAddingSubtask(null)}>✕</Button>
                          </div>
                        )}

                        {taskSubtasks.map(sub => {
                          const subMicros = microtasks.filter(m => m.subtask_id === sub.id)
                          const subLogged = computeLoggedForSubTask(sub.id, initTimelogs)
                          const isSubExpanded = expandedSubtasks.has(sub.id)
                          const doneMicros = subMicros.filter(m => m.is_done).length

                          return (
                            <div key={sub.id} className="border-b border-border/10 last:border-0">
                              <div className="flex items-center gap-2 px-2 py-1.5 hover:bg-muted/10 group">
                                <button onClick={() => setExpandedSubtasks(prev => {
                                  const s = new Set(prev); s.has(sub.id) ? s.delete(sub.id) : s.add(sub.id); return s
                                })} className="text-muted-foreground">
                                  {isSubExpanded ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
                                </button>
                                <span className="flex-1 text-xs">{sub.name}</span>
                                <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                                  <Badge variant={(PRIORITY_COLORS[sub.priority] ?? "secondary") as any} className="text-[9px] py-0">{sub.priority}</Badge>
                                  <span className="font-mono">{sub.estimated_hours}h est · {subLogged.toFixed(1)}h</span>
                                  <VarianceBadge estimated={Number(sub.estimated_hours)} logged={subLogged} />
                                  {subMicros.length > 0 && <span>{doneMicros}/{subMicros.length} ✓</span>}
                                  <select value={sub.status} onChange={e => updateSubtaskStatus(sub.id, e.target.value)}
                                    className="bg-transparent border border-border/30 rounded px-1 py-0 text-[9px]">
                                    {STATUS_OPTS.map(s => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
                                  </select>
                                  {canEdit && (
                                    <button onClick={() => { setAddingMicrotask(sub.id); setNewMicrotaskName(""); setExpandedSubtasks(prev => new Set([...prev, sub.id])) }}
                                      className="opacity-0 group-hover:opacity-100 transition-opacity text-[9px] text-primary">
                                      <Plus className="h-2.5 w-2.5" />
                                    </button>
                                  )}
                                </div>
                              </div>

                              {/* Micro-tasks */}
                              {isSubExpanded && (
                                <div className="ml-5 border-l border-border/20 pl-2 pb-1">
                                  {addingMicrotask === sub.id && (
                                    <div className="flex gap-1.5 px-1 py-1">
                                      <Input autoFocus value={newMicrotaskName} onChange={e => setNewMicrotaskName(e.target.value)}
                                        placeholder="Micro-task…" className="h-6 text-[11px]"
                                        onKeyDown={e => { if (e.key === "Enter") addMicrotask(sub.id); if (e.key === "Escape") setAddingMicrotask(null) }} />
                                      <Button size="sm" className="h-6 text-[10px]" onClick={() => addMicrotask(sub.id)}>Add</Button>
                                      <Button size="sm" variant="ghost" className="h-6" onClick={() => setAddingMicrotask(null)}>✕</Button>
                                    </div>
                                  )}
                                  {subMicros.map(micro => (
                                    <div key={micro.id} className="flex items-center gap-2 px-1 py-0.5 hover:bg-muted/10 group">
                                      <button onClick={() => toggleMicrotask(micro.id, micro.is_done)}>
                                        {micro.is_done
                                          ? <CheckSquare className="h-3 w-3 text-[hsl(142_71%_45%)]" />
                                          : <Square className="h-3 w-3 text-muted-foreground" />}
                                      </button>
                                      <span className={cn("text-[11px] flex-1", micro.is_done && "line-through text-muted-foreground")}>{micro.name}</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )
                        })}

                        {taskSubtasks.length === 0 && addingSubtask !== task.id && (
                          <p className="text-[11px] text-muted-foreground px-4 py-2">No sub-tasks — click to add</p>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
