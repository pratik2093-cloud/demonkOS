"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { TaskDetailDrawer } from "@/components/tasks/TaskDetailDrawer"
import {
  ChevronDown,
  ChevronRight,
  Plus,
  Clock,
  AlertTriangle,
  CheckSquare,
  Square,
  Loader2,
  Trash2,
  User,
  Zap,
  Sparkles,
  Layers,
  Edit2,
  FileText,
  Paperclip,
} from "lucide-react"
import { cn } from "@/lib/utils"

// ── Types ──────────────────────────────────────────────────────
export interface Stage {
  id: string
  stage_name: string
  role_name: string
  hrs_per_person?: number
  num_people?: number
  hourly_rate?: number
  sort_order?: number
  start_date?: string | null
  end_date?: string | null
  progress?: number
  stage_cost?: number
  total_hours?: number
  is_pre_task?: boolean
}

export interface Task {
  id: string
  stage_id: string | null
  name: string
  description?: string | null
  status: string
  assigned_to: string | null
  estimated_hours: number
  actual_hours?: number
  start_date?: string
  due_date?: string
  priority?: string
}

export interface SubTask {
  id: string
  task_id: string
  name: string
  status: string
  assigned_to: string | null
  estimated_hours: number
  priority?: string
}

export interface MicroTask {
  id: string
  subtask_id: string
  name: string
  is_done: boolean
}

export interface Timelog {
  task_id: string | null
  sub_task_id?: string | null
  hours_logged: number
}

export interface Member {
  id: string
  name: string
  role: string
}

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
  onTasksChange?: (tasks: Task[], subtasks: SubTask[], microtasks: MicroTask[]) => void
}

const STATUS_OPTS = ["TODO", "NOT_STARTED", "IN_PROGRESS", "IN_REVIEW", "BLOCKED", "DONE"]
const PRIORITY_OPTS = ["P1", "P2", "P3", "P4"]

// ── Variance badge ────────────────────────────────────────────
function VarianceBadge({ estimated, logged }: { estimated: number; logged: number }) {
  if (!logged) return <span className="text-xs text-muted-foreground font-mono">—</span>
  const pct = estimated > 0 ? ((logged - estimated) / estimated) * 100 : 0
  const color = Math.abs(pct) <= 10 ? "text-emerald-400" : pct <= 20 ? "text-amber-400" : "text-destructive"
  const sign = pct > 0 ? "+" : ""
  return <span className={cn("text-xs font-mono font-semibold", color)}>{sign}{pct.toFixed(0)}%</span>
}

function computeLoggedForTask(taskId: string, timelogs: Timelog[]) {
  return timelogs.filter(t => t.task_id === taskId).reduce((s, t) => s + Number(t.hours_logged), 0)
}

export function TaskTreeClient({
  projectId,
  stages,
  initialTasks,
  initialSubtasks,
  initialMicrotasks,
  timelogs: initTimelogs,
  members,
  role,
  currentUserId,
  onTasksChange,
}: Props) {
  const [tasks, setTasks] = useState<Task[]>(initialTasks)
  const [subtasks, setSubtasks] = useState<SubTask[]>(initialSubtasks)
  const [microtasks, setMicrotasks] = useState<MicroTask[]>(initialMicrotasks)
  const [expandedTasks, setExpandedTasks] = useState<Set<string>>(new Set(initialTasks.map(t => t.id)))
  const [expandedSubtasks, setExpandedSubtasks] = useState<Set<string>>(new Set())
  const [addingTask, setAddingTask] = useState<string | null>(null) // stageId or "unassigned"
  const [addingSubtask, setAddingSubtask] = useState<string | null>(null)
  const [addingMicrotask, setAddingMicrotask] = useState<string | null>(null)
  const [newTaskName, setNewTaskName] = useState("")
  const [newSubtaskName, setNewSubtaskName] = useState("")
  const [newMicrotaskName, setNewMicrotaskName] = useState("")
  const [saving, setSaving] = useState(false)
  const [seedingStages, setSeedingStages] = useState(false)

  // Task Detail Drawer state
  const [activeDrawerTaskId, setActiveDrawerTaskId] = useState<string | null>(null)
  const [activeDrawerTaskData, setActiveDrawerTaskData] = useState<any | null>(null)

  // Subtask Edit inline state
  const [editingSubtaskId, setEditingSubtaskId] = useState<string | null>(null)
  const [subtaskNameInput, setSubtaskNameInput] = useState("")

  const canEdit = true
  const canDelete = ["DIRECTOR", "PM"].includes(role)

  const notifyChange = (updatedTasks: Task[], updatedSubtasks: SubTask[], updatedMicrotasks: MicroTask[]) => {
    onTasksChange?.(updatedTasks, updatedSubtasks, updatedMicrotasks)
  }

  // Open Drawer for Task
  const handleOpenTaskDetail = (taskObj: Task) => {
    const stageObj = stages.find(s => s.id === taskObj.stage_id)
    const taskSubs = subtasks.filter(s => s.task_id === taskObj.id)
    const taskData = {
      id: taskObj.id,
      name: taskObj.name,
      description: taskObj.description,
      projectName: "Current Project Workspace",
      projectId,
      stageName: stageObj?.stage_name || "General Execution",
      stageId: taskObj.stage_id,
      estimatedHours: taskObj.estimated_hours,
      actualHours: taskObj.actual_hours,
      loggedHours: computeLoggedForTask(taskObj.id, initTimelogs),
      status: taskObj.status,
      priority: taskObj.priority || "NORMAL",
      assignedTo: taskObj.assigned_to,
      isPreTask: stageObj?.stage_name.toLowerCase().includes("pre-project") || taskObj.name.startsWith("0."),
      subtasks: taskSubs.map(s => ({
        ...s,
        isDone: s.status === "DONE",
        microtasks: microtasks.filter(m => m.subtask_id === s.id),
      })),
    }

    setActiveDrawerTaskData(taskData)
    setActiveDrawerTaskId(taskObj.id)
  }

  // ── Seed Master Blueprint Stages ──
  const handleSeedBlueprint = async () => {
    setSeedingStages(true)
    try {
      const res = await fetch(`/api/projects/${projectId}/stages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ templateId: "tpl-web-master" }),
      })
      if (res.ok) {
        window.location.reload()
      }
    } catch (err) {
      console.error("Seed blueprint error:", err)
    } finally {
      setSeedingStages(false)
    }
  }

  // ── Task CRUD ────────────────────────────────────────────────
  const addTask = async (stageId: string | null) => {
    if (!newTaskName.trim()) return
    setSaving(true)

    const newTaskObj: Task = {
      id: crypto.randomUUID(),
      stage_id: stageId === "unassigned" ? null : stageId,
      name: newTaskName.trim(),
      status: "TODO",
      assigned_to: null,
      estimated_hours: 4,
    }

    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          stageId: stageId === "unassigned" ? null : stageId,
          name: newTaskName.trim(),
          estimatedHours: 4,
        }),
      })
      const data = await res.json()
      const realId = data?.id || newTaskObj.id
      const nextTasks = [...tasks, { ...newTaskObj, id: realId }]
      setTasks(nextTasks)
      setExpandedTasks(prev => new Set([...prev, realId]))
      notifyChange(nextTasks, subtasks, microtasks)
    } catch (err) {
      const nextTasks = [...tasks, newTaskObj]
      setTasks(nextTasks)
      notifyChange(nextTasks, subtasks, microtasks)
    } finally {
      setNewTaskName("")
      setAddingTask(null)
      setSaving(false)
    }
  }

  const updateTaskStatus = async (taskId: string, status: string) => {
    const nextTasks = tasks.map(t => (t.id === taskId ? { ...t, status } : t))
    setTasks(nextTasks)
    notifyChange(nextTasks, subtasks, microtasks)

    await fetch(`/api/tasks/${taskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    }).catch(() => {})
  }

  const deleteTask = async (taskId: string) => {
    const nextTasks = tasks.filter(t => t.id !== taskId)
    const nextSubtasks = subtasks.filter(s => s.task_id !== taskId)
    setTasks(nextTasks)
    setSubtasks(nextSubtasks)
    notifyChange(nextTasks, nextSubtasks, microtasks)

    await fetch(`/api/tasks/${taskId}`, { method: "DELETE" }).catch(() => {})
  }

  // ── Subtask CRUD ─────────────────────────────────────────────
  const addSubtask = async (taskId: string) => {
    if (!newSubtaskName.trim()) return
    setSaving(true)

    const newSubObj: SubTask = {
      id: crypto.randomUUID(),
      task_id: taskId,
      name: newSubtaskName.trim(),
      status: "TODO",
      assigned_to: null,
      estimated_hours: 2,
    }

    try {
      const res = await fetch("/api/subtasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          taskId,
          projectId,
          name: newSubtaskName.trim(),
          estimatedHours: 2,
        }),
      })
      const data = await res.json()
      const realId = data?.id || newSubObj.id
      const nextSubs = [...subtasks, { ...newSubObj, id: realId }]
      setSubtasks(nextSubs)
      setExpandedSubtasks(prev => new Set([...prev, realId]))
      notifyChange(tasks, nextSubs, microtasks)
    } catch (_) {
      const nextSubs = [...subtasks, newSubObj]
      setSubtasks(nextSubs)
      notifyChange(tasks, nextSubs, microtasks)
    } finally {
      setNewSubtaskName("")
      setAddingSubtask(null)
      setSaving(false)
    }
  }

  const updateSubtaskStatus = async (id: string, status: string) => {
    const nextSubs = subtasks.map(s => (s.id === id ? { ...s, status } : s))
    setSubtasks(nextSubs)
    notifyChange(tasks, nextSubs, microtasks)

    await fetch(`/api/subtasks/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    }).catch(() => {})
  }

  const handleSaveSubtaskName = async (subId: string) => {
    if (!subtaskNameInput.trim()) return
    const nextSubs = subtasks.map(s => (s.id === subId ? { ...s, name: subtaskNameInput.trim() } : s))
    setSubtasks(nextSubs)
    setEditingSubtaskId(null)
    notifyChange(tasks, nextSubs, microtasks)

    await fetch(`/api/subtasks/${subId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: subtaskNameInput.trim() }),
    }).catch(() => {})
  }

  // ── Microtask CRUD ───────────────────────────────────────────
  const addMicrotask = async (subtaskId: string) => {
    if (!newMicrotaskName.trim()) return
    setSaving(true)

    const newMicroObj: MicroTask = {
      id: crypto.randomUUID(),
      subtask_id: subtaskId,
      name: newMicrotaskName.trim(),
      is_done: false,
    }

    try {
      const res = await fetch("/api/microtasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subtaskId,
          name: newMicrotaskName.trim(),
        }),
      })
      const data = await res.json()
      const realId = data?.id || newMicroObj.id
      const nextMicros = [...microtasks, { ...newMicroObj, id: realId }]
      setMicrotasks(nextMicros)
      notifyChange(tasks, subtasks, nextMicros)
    } catch (_) {
      const nextMicros = [...microtasks, newMicroObj]
      setMicrotasks(nextMicros)
      notifyChange(tasks, subtasks, nextMicros)
    } finally {
      setNewMicrotaskName("")
      setAddingMicrotask(null)
      setSaving(false)
    }
  }

  const toggleMicrotask = async (id: string, is_done: boolean) => {
    const nextMicros = microtasks.map(m => (m.id === id ? { ...m, is_done } : m))
    setMicrotasks(nextMicros)
    notifyChange(tasks, subtasks, nextMicros)

    await fetch(`/api/microtasks/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_done }),
    }).catch(() => {})
  }

  // Rolled up metrics
  const estTotal = tasks.reduce((s, t) => s + Number(t.estimated_hours || 0), 0)
  const loggedTotal = tasks.reduce((s, t) => s + computeLoggedForTask(t.id, initTimelogs), 0)
  const doneCount = tasks.filter(t => t.status === "DONE").length
  const unassignedTasks = tasks.filter(t => !t.stage_id || !stages.some(s => s.id === t.stage_id))

  return (
    <div className="space-y-4">
      {/* ── KPI STATS HEADER ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 space-y-0.5">
          <p className="text-xs font-mono uppercase text-muted-foreground">Total Tasks</p>
          <p className="text-xl font-bold font-mono text-foreground">{tasks.length}</p>
        </div>
        <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 space-y-0.5">
          <p className="text-xs font-mono uppercase text-muted-foreground">Completed</p>
          <p className="text-xl font-bold font-mono text-emerald-400">
            {doneCount} / {tasks.length}
          </p>
        </div>
        <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 space-y-0.5">
          <p className="text-xs font-mono uppercase text-muted-foreground">Estimated Hours</p>
          <p className="text-xl font-bold font-mono text-primary">{estTotal.toFixed(0)} hrs</p>
        </div>
        <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 space-y-0.5">
          <p className="text-xs font-mono uppercase text-muted-foreground">Logged Hours</p>
          <p className="text-xl font-bold font-mono text-foreground">{loggedTotal.toFixed(1)} hrs</p>
        </div>
      </div>

      {/* ── EMPTY STAGES BLUEPRINT SEEDER ── */}
      {stages.length === 0 && (
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 text-center space-y-3">
          <Layers className="h-8 w-8 text-primary mx-auto" />
          <div>
            <h3 className="font-bold text-base text-foreground">No Delivery Stages Configured</h3>
            <p className="text-xs text-muted-foreground max-w-md mx-auto mt-1">
              Load the complete 13-stage Master Design &amp; Development Blueprint with pre-build tasks, wireframing, CAD, tokens, and QA.
            </p>
          </div>
          <Button
            onClick={handleSeedBlueprint}
            disabled={seedingStages}
            className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs flex items-center gap-2 mx-auto shadow-md"
          >
            {seedingStages ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Zap className="h-3.5 w-3.5" />}
            {seedingStages ? "Seeding 13 Stages & Tasks..." : "⚡ Load 13-Stage Master Blueprint"}
          </Button>
        </div>
      )}

      {/* ── STAGES WITH TASKS TREE ── */}
      {stages.map(stage => {
        const stageTasks = tasks.filter(t => t.stage_id === stage.id)
        const stageLogged = stageTasks.reduce((s, t) => s + computeLoggedForTask(t.id, initTimelogs), 0)
        const stageEst = (stage.hrs_per_person || 0) * (stage.num_people || 1)
        const isPreTask =
          stage.is_pre_task ||
          stage.stage_name.toLowerCase().includes("pre-project") ||
          stage.stage_name.toLowerCase().includes("business development") ||
          stage.stage_name.startsWith("0.")

        return (
          <Card key={stage.id} className={cn("border-slate-800 bg-slate-900/80 shadow-md", isPreTask && "border-amber-500/30 bg-amber-950/10")}>
            <CardHeader className="py-3 px-4 flex flex-row items-center justify-between space-y-0 bg-slate-950/60 rounded-t-xl border-b border-slate-800">
              <div className="flex items-center gap-2.5 flex-wrap">
                <CardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
                  {stage.stage_name}
                  {isPreTask && (
                    <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/40 text-[10px] font-bold">
                      ⚡ PRE-TASK / BD SCOPING
                    </Badge>
                  )}
                </CardTitle>
                <Badge variant="outline" className="text-[10px] border-slate-700 font-semibold">
                  {stage.role_name}
                </Badge>
                <span className="text-xs text-muted-foreground font-mono">
                  {stageEst}h est · {stageLogged.toFixed(1)}h logged
                </span>
              </div>
              {canEdit && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 text-xs font-semibold hover:bg-slate-800 text-primary"
                  onClick={() => {
                    setAddingTask(stage.id)
                    setNewTaskName("")
                  }}
                >
                  <Plus className="h-3 w-3 mr-1" /> + Add Task
                </Button>
              )}
            </CardHeader>
            <CardContent className="p-0">
              {/* Add task inline input */}
              {addingTask === stage.id && (
                <div className="flex gap-2 p-3 bg-slate-950/80 border-b border-slate-800 animate-fade-in">
                  <Input
                    autoFocus
                    value={newTaskName}
                    onChange={e => setNewTaskName(e.target.value)}
                    placeholder="Enter task name…"
                    className="h-8 text-xs bg-slate-900 border-slate-800"
                    onKeyDown={e => {
                      if (e.key === "Enter") addTask(stage.id)
                      if (e.key === "Escape") setAddingTask(null)
                    }}
                  />
                  <Button size="sm" className="h-8 text-xs bg-primary text-primary-foreground font-semibold" onClick={() => addTask(stage.id)} disabled={saving}>
                    {saving ? <Loader2 className="h-3 w-3 animate-spin" /> : "Add Task"}
                  </Button>
                  <Button size="sm" variant="ghost" className="h-8 text-xs" onClick={() => setAddingTask(null)}>
                    ✕
                  </Button>
                </div>
              )}

              {stageTasks.length === 0 && addingTask !== stage.id && (
                <p className="text-xs text-muted-foreground text-center py-4">No tasks in this stage yet.</p>
              )}

              {/* Task Items */}
              <div className="divide-y divide-slate-800/50">
                {stageTasks.map(task => {
                  const taskSubtasks = subtasks.filter(s => s.task_id === task.id)
                  const taskLogged = computeLoggedForTask(task.id, initTimelogs)
                  const isExpanded = expandedTasks.has(task.id)

                  return (
                    <div key={task.id} className="p-3 hover:bg-slate-800/30 transition-colors">
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            setExpandedTasks(prev => {
                              const s = new Set(prev)
                              s.has(task.id) ? s.delete(task.id) : s.add(task.id)
                              return s
                            })
                          }}
                          className="text-muted-foreground hover:text-foreground p-0.5"
                        >
                          {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                        </button>

                        {/* Task Title (click opens detail drawer) */}
                        <div
                          onClick={() => handleOpenTaskDetail(task)}
                          className="flex-1 cursor-pointer group/title flex items-center gap-2"
                        >
                          <span className={cn("text-xs font-semibold group-hover/title:text-primary transition-colors", task.status === "DONE" ? "line-through text-muted-foreground" : "text-foreground")}>
                            {task.name}
                          </span>
                          {task.description && <FileText className="h-3 w-3 text-muted-foreground" />}
                        </div>

                        <div className="flex items-center gap-2.5 text-xs text-muted-foreground">
                          <span className="font-mono">{task.estimated_hours}h est</span>
                          <select
                            value={task.status}
                            onChange={e => updateTaskStatus(task.id, e.target.value)}
                            className={cn(
                              "bg-slate-950 border border-slate-800 rounded-lg px-2 py-0.5 text-[11px] font-semibold cursor-pointer",
                              task.status === "DONE" ? "text-emerald-400 border-emerald-500/40" : "text-foreground"
                            )}
                          >
                            {STATUS_OPTS.map(s => (
                              <option key={s} value={s}>
                                {s.replace(/_/g, " ")}
                              </option>
                            ))}
                          </select>

                          {/* Edit / Details Button */}
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleOpenTaskDetail(task)}
                            className="h-6 text-[10px] border-slate-700 bg-slate-900 hover:bg-slate-800 hover:text-primary px-2 font-semibold"
                          >
                            <Edit2 className="h-2.5 w-2.5 mr-1" /> Details
                          </Button>

                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => deleteTask(task.id)}
                              className="text-muted-foreground hover:text-destructive transition-colors p-1"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {canEdit && (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-6 text-[10px] text-primary"
                              onClick={() => {
                                setAddingSubtask(task.id)
                                setNewSubtaskName("")
                                setExpandedTasks(prev => new Set([...prev, task.id]))
                              }}
                            >
                              <Plus className="h-3 w-3 mr-0.5" /> Sub-task
                            </Button>
                          )}
                        </div>
                      </div>

                      {/* Subtasks Container */}
                      {isExpanded && (
                        <div className="mt-2 ml-6 pl-3 border-l border-slate-800 space-y-1.5 animate-fade-in">
                          {addingSubtask === task.id && (
                            <div className="flex gap-2 py-1.5">
                              <Input
                                autoFocus
                                value={newSubtaskName}
                                onChange={e => setNewSubtaskName(e.target.value)}
                                placeholder="Sub-task name…"
                                className="h-7 text-xs bg-slate-950 border-slate-800"
                                onKeyDown={e => {
                                  if (e.key === "Enter") addSubtask(task.id)
                                  if (e.key === "Escape") setAddingSubtask(null)
                                }}
                              />
                              <Button size="sm" className="h-7 text-xs bg-primary text-primary-foreground" onClick={() => addSubtask(task.id)} disabled={saving}>
                                Add
                              </Button>
                              <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => setAddingSubtask(null)}>
                                ✕
                              </Button>
                            </div>
                          )}

                          {taskSubtasks.map(sub => {
                            const subMicros = microtasks.filter(m => m.subtask_id === sub.id)
                            const isSubExpanded = expandedSubtasks.has(sub.id)
                            const doneMicros = subMicros.filter(m => m.is_done).length
                            const isEditingSub = editingSubtaskId === sub.id

                            return (
                              <div key={sub.id} className="py-1">
                                <div className="flex items-center gap-2 text-xs group/sub">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setExpandedSubtasks(prev => {
                                        const s = new Set(prev)
                                        s.has(sub.id) ? s.delete(sub.id) : s.add(sub.id)
                                        return s
                                      })
                                    }}
                                    className="text-muted-foreground hover:text-foreground"
                                  >
                                    {isSubExpanded ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
                                  </button>

                                  {isEditingSub ? (
                                    <div className="flex items-center gap-1.5 flex-1">
                                      <Input
                                        autoFocus
                                        value={subtaskNameInput}
                                        onChange={e => setSubtaskNameInput(e.target.value)}
                                        className="h-6 text-xs bg-slate-950 border-slate-700 flex-1"
                                        onKeyDown={e => {
                                          if (e.key === "Enter") handleSaveSubtaskName(sub.id)
                                          if (e.key === "Escape") setEditingSubtaskId(null)
                                        }}
                                      />
                                      <Button size="sm" className="h-6 text-[10px] bg-primary text-primary-foreground px-2" onClick={() => handleSaveSubtaskName(sub.id)}>
                                        Save
                                      </Button>
                                    </div>
                                  ) : (
                                    <span
                                      onClick={() => {
                                        setEditingSubtaskId(sub.id)
                                        setSubtaskNameInput(sub.name)
                                      }}
                                      className={cn("flex-1 text-slate-300 font-medium cursor-pointer hover:text-primary transition-colors", sub.status === "DONE" && "line-through text-muted-foreground")}
                                    >
                                      {sub.name}
                                    </span>
                                  )}

                                  <span className="text-[10px] text-muted-foreground font-mono">
                                    {doneMicros}/{subMicros.length} microtasks
                                  </span>

                                  <div className="flex items-center gap-1 opacity-0 group-hover/sub:opacity-100 transition-opacity">
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      className="h-5 text-[9px] text-slate-400 hover:text-primary px-1.5"
                                      onClick={() => {
                                        setEditingSubtaskId(sub.id)
                                        setSubtaskNameInput(sub.name)
                                      }}
                                    >
                                      Edit
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      className="h-5 text-[9px] text-primary px-1.5"
                                      onClick={() => {
                                        setAddingMicrotask(sub.id)
                                        setNewMicrotaskName("")
                                        setExpandedSubtasks(prev => new Set([...prev, sub.id]))
                                      }}
                                    >
                                      + Checklist
                                    </Button>
                                  </div>
                                </div>

                                {/* Microtask Checklist */}
                                {isSubExpanded && (
                                  <div className="mt-1 ml-5 pl-2.5 border-l border-slate-800 space-y-1">
                                    {addingMicrotask === sub.id && (
                                      <div className="flex gap-1.5 py-1">
                                        <Input
                                          autoFocus
                                          value={newMicrotaskName}
                                          onChange={e => setNewMicrotaskName(e.target.value)}
                                          placeholder="Checklist item…"
                                          className="h-6 text-[11px] bg-slate-950 border-slate-800"
                                          onKeyDown={e => {
                                            if (e.key === "Enter") addMicrotask(sub.id)
                                            if (e.key === "Escape") setAddingMicrotask(null)
                                          }}
                                        />
                                        <Button size="sm" className="h-6 text-[10px] bg-primary text-primary-foreground" onClick={() => addMicrotask(sub.id)}>
                                          Add
                                        </Button>
                                      </div>
                                    )}
                                    {subMicros.map(m => (
                                      <div key={m.id} className="flex items-center gap-2 py-0.5 text-[11px]">
                                        <button
                                          type="button"
                                          onClick={() => toggleMicrotask(m.id, !m.is_done)}
                                          className="text-muted-foreground hover:text-foreground"
                                        >
                                          {m.is_done ? (
                                            <CheckSquare className="h-3.5 w-3.5 text-emerald-400" />
                                          ) : (
                                            <Square className="h-3.5 w-3.5 text-muted-foreground" />
                                          )}
                                        </button>
                                        <span className={cn(m.is_done ? "line-through text-muted-foreground" : "text-slate-300")}>
                                          {m.name}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        )
      })}

      {/* ── UNASSIGNED GENERAL TASKS SECTION ── */}
      {unassignedTasks.length > 0 && (
        <Card className="border-slate-800 bg-slate-900/80 shadow-md">
          <CardHeader className="py-3 px-4 flex flex-row items-center justify-between space-y-0 bg-slate-950/60 rounded-t-xl border-b border-slate-800">
            <CardTitle className="text-sm font-bold text-foreground">General / Unassigned Tasks ({unassignedTasks.length})</CardTitle>
            {canEdit && (
              <Button
                size="sm"
                variant="ghost"
                className="h-7 text-xs text-primary"
                onClick={() => {
                  setAddingTask("unassigned")
                  setNewTaskName("")
                }}
              >
                <Plus className="h-3 w-3 mr-1" /> + Add Task
              </Button>
            )}
          </CardHeader>
          <CardContent className="p-0 divide-y divide-slate-800/50">
            {addingTask === "unassigned" && (
              <div className="flex gap-2 p-3 bg-slate-950/80 border-b border-slate-800">
                <Input
                  autoFocus
                  value={newTaskName}
                  onChange={e => setNewTaskName(e.target.value)}
                  placeholder="Task name…"
                  className="h-8 text-xs bg-slate-900 border-slate-800"
                  onKeyDown={e => {
                    if (e.key === "Enter") addTask(null)
                    if (e.key === "Escape") setAddingTask(null)
                  }}
                />
                <Button size="sm" className="h-8 text-xs bg-primary text-primary-foreground font-semibold" onClick={() => addTask(null)} disabled={saving}>
                  Add
                </Button>
              </div>
            )}
            {unassignedTasks.map(t => (
              <div key={t.id} className="p-3 flex items-center justify-between">
                <div
                  onClick={() => handleOpenTaskDetail(t)}
                  className="text-xs font-semibold text-foreground cursor-pointer hover:text-primary"
                >
                  {t.name}
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={t.status}
                    onChange={e => updateTaskStatus(t.id, e.target.value)}
                    className="bg-slate-950 border border-slate-800 rounded-lg px-2 py-0.5 text-[11px] font-semibold text-foreground cursor-pointer"
                  >
                    {STATUS_OPTS.map(s => (
                      <option key={s} value={s}>
                        {s.replace(/_/g, " ")}
                      </option>
                    ))}
                  </select>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleOpenTaskDetail(t)}
                    className="h-6 text-[10px] border-slate-700 bg-slate-900 hover:bg-slate-800 hover:text-primary px-2 font-semibold"
                  >
                    <Edit2 className="h-2.5 w-2.5 mr-1" /> Details
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* ── TASK DETAIL DRAWER ── */}
      {activeDrawerTaskId && (
        <TaskDetailDrawer
          taskId={activeDrawerTaskId}
          initialTaskData={activeDrawerTaskData}
          currentUserId={currentUserId}
          userName={members.find(m => m.id === currentUserId)?.name || "Studio Member"}
          role={role}
          isOpen={!!activeDrawerTaskId}
          onClose={() => setActiveDrawerTaskId(null)}
          onTaskUpdated={updated => {
            const nextTasks = tasks.map(t => (t.id === updated.id ? { ...t, ...updated } : t))
            setTasks(nextTasks)
            notifyChange(nextTasks, subtasks, microtasks)
          }}
          onTaskDeleted={deletedId => {
            const nextTasks = tasks.filter(t => t.id !== deletedId)
            setTasks(nextTasks)
            notifyChange(nextTasks, subtasks, microtasks)
          }}
        />
      )}
    </div>
  )
}
