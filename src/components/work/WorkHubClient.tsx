"use client"

import { useState, useEffect, useMemo } from "react"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { TaskDetailDrawer } from "@/components/tasks/TaskDetailDrawer"
import {
  CheckSquare,
  Play,
  Pause,
  Square,
  Clock,
  Filter,
  Plus,
  ChevronRight,
  ChevronDown,
  LayoutList,
  Kanban,
  AlertCircle,
  CheckCircle2,
  Calendar,
  Sparkles,
  User,
  ArrowRight,
  FolderKanban,
  Layers,
  Search,
  Loader2,
  Trash2,
  X,
  Zap,
  Edit2,
  FileText,
  Paperclip,
} from "lucide-react"
import { cn } from "@/lib/utils"

export interface WorkTask {
  id: string
  name: string
  description?: string | null
  projectName: string
  projectId: string
  stageName: string
  stageId?: string
  estimatedHours: number
  loggedHours: number
  status: "TODO" | "IN_PROGRESS" | "IN_REVIEW" | "DONE" | "BLOCKED"
  priority: "URGENT" | "HIGH" | "NORMAL"
  dueDate?: string
  assignedTo: string
  isPreTask?: boolean
  subtasks?: Array<{
    id: string
    name: string
    isDone: boolean
    microtasks?: Array<{ id: string; name: string; isDone: boolean }>
  }>
}

interface ProjectItem {
  id: string
  name: string
  status?: string
  service_type?: string
}

interface StageItem {
  id: string
  project_id: string
  stage_name: string
}

interface Props {
  initialTasks: WorkTask[]
  projects: ProjectItem[]
  stages: StageItem[]
  currentUserId: string
  userName: string
  role: string
}

export function WorkHubClient({
  initialTasks,
  projects,
  stages,
  currentUserId,
  userName,
  role,
}: Props) {
  const [tasks, setTasks] = useState<WorkTask[]>(initialTasks)
  const [selectedProjectId, setSelectedProjectId] = useState<string>("ALL")
  const [activeFilter, setActiveFilter] = useState<"ALL" | "PRE_TASKS" | "IN_PROGRESS" | "TODO" | "NEEDS_REVIEW" | "DONE">("ALL")
  const [selectedPriority, setSelectedPriority] = useState<string>("ALL")
  const [viewMode, setViewMode] = useState<"LIST" | "BOARD">("LIST")
  const [searchQuery, setSearchQuery] = useState("")
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null)

  // Task Detail Drawer state
  const [activeDrawerTaskId, setActiveDrawerTaskId] = useState<string | null>(null)
  const [activeDrawerTaskData, setActiveDrawerTaskData] = useState<any | null>(null)

  // Quick Add Task Modal State
  const [showAddModal, setShowAddModal] = useState(false)
  const [newTaskProjectId, setNewTaskProjectId] = useState(projects[0]?.id || "")
  const [newTaskStageId, setNewTaskStageId] = useState("")
  const [newTaskName, setNewTaskName] = useState("")
  const [newTaskHours, setNewTaskHours] = useState("4")
  const [newTaskPriority, setNewTaskPriority] = useState("NORMAL")
  const [isCreatingTask, setIsCreatingTask] = useState(false)

  // Active Timer state
  const [activeTimerTaskId, setActiveTimerTaskId] = useState<string | null>(initialTasks[0]?.id || null)
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false)
  const [timerSeconds, setTimerSeconds] = useState<number>(0)

  useEffect(() => {
    let interval: NodeJS.Timeout
    if (isTimerRunning && activeTimerTaskId) {
      interval = setInterval(() => {
        setTimerSeconds(prev => prev + 1)
      }, 1000)
    }
    return () => clearInterval(interval)
  }, [isTimerRunning, activeTimerTaskId])

  const formatTimer = (totalSec: number) => {
    const hrs = Math.floor(totalSec / 3600)
    const mins = Math.floor((totalSec % 3600) / 60)
    const secs = totalSec % 60
    return `${hrs.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
  }

  // Multi-Select & Bulk Operations State
  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>([])

  const handleToggleSelectTask = (id: string) => {
    setSelectedTaskIds(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    )
  }

  const handleSelectAllFiltered = () => {
    if (selectedTaskIds.length === filteredTasks.length) {
      setSelectedTaskIds([])
    } else {
      setSelectedTaskIds(filteredTasks.map(t => t.id))
    }
  }

  const handleBulkStatus = async (status: "TODO" | "IN_PROGRESS" | "DONE") => {
    if (selectedTaskIds.length === 0) return
    setTasks(prev =>
      prev.map(t => (selectedTaskIds.includes(t.id) ? { ...t, status } : t))
    )
    for (const id of selectedTaskIds) {
      try {
        await fetch(`/api/tasks/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status }),
        })
      } catch (_) {}
    }
    setSelectedTaskIds([])
  }

  const handleBulkPriority = async (priority: "URGENT" | "HIGH" | "NORMAL") => {
    if (selectedTaskIds.length === 0) return
    setTasks(prev =>
      prev.map(t => (selectedTaskIds.includes(t.id) ? { ...t, priority } : t))
    )
    setSelectedTaskIds([])
  }

  // 1-Click Timer Start
  const handleStartTimer = (task: WorkTask) => {
    setActiveTimerTaskId(task.id)
    setIsTimerRunning(true)
    setTimerSeconds(0)
  }

  const handleToggleTimer = () => {
    setIsTimerRunning(prev => !prev)
  }

  const handleStopTimer = async () => {
    if (!activeTimerTaskId) return
    const runningTask = tasks.find(t => t.id === activeTimerTaskId)
    const hoursToAdd = Number((timerSeconds / 3600).toFixed(2))

    if (runningTask) {
      setTasks(prev =>
        prev.map(t =>
          t.id === activeTimerTaskId
            ? { ...t, loggedHours: Number((t.loggedHours + hoursToAdd).toFixed(1)) }
            : t
        )
      )
    }

    try {
      await fetch("/api/timelogs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          taskId: activeTimerTaskId,
          projectId: runningTask?.projectId,
          hoursLogged: hoursToAdd > 0.05 ? hoursToAdd : 0.1,
          description: `Work on ${runningTask?.name || "Task"}`,
        }),
      })
    } catch (_) {}

    setActiveTimerTaskId(null)
    setIsTimerRunning(false)
    setTimerSeconds(0)
  }

  // Open Drawer for Task
  const handleOpenTaskDetail = (task: WorkTask) => {
    setActiveDrawerTaskData({
      id: task.id,
      name: task.name,
      description: task.description,
      projectName: task.projectName,
      projectId: task.projectId,
      stageName: task.stageName,
      stageId: task.stageId,
      estimatedHours: task.estimatedHours,
      loggedHours: task.loggedHours,
      status: task.status,
      priority: task.priority,
      assignedTo: task.assignedTo,
      isPreTask: task.isPreTask,
      subtasks: task.subtasks || [],
    })
    setActiveDrawerTaskId(task.id)
  }

  // Quick Status Toggle & Database Sync
  const handleStatusChange = (taskId: string, newStatus: WorkTask["status"]) => {
    setTasks(prev =>
      prev.map(t => (t.id === taskId ? { ...t, status: newStatus } : t))
    )
    fetch(`/api/tasks/${taskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    }).catch(() => {})
  }

  // Toggle Subtask
  const handleToggleSubtask = (taskId: string, subtaskId: string) => {
    setTasks(prev =>
      prev.map(t => {
        if (t.id !== taskId || !t.subtasks) return t
        const updatedSubs = t.subtasks.map(s =>
          s.id === subtaskId ? { ...s, isDone: !s.isDone } : s
        )
        return { ...t, subtasks: updatedSubs }
      })
    )
    fetch(`/api/subtasks/${subtaskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "DONE" }),
    }).catch(() => {})
  }

  // Quick Add Task Submission
  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTaskName.trim() || !newTaskProjectId) return
    setIsCreatingTask(true)

    const selectedProj = projects.find(p => p.id === newTaskProjectId)
    const selectedStg = stages.find(s => s.id === newTaskStageId)

    const payload = {
      projectId: newTaskProjectId,
      stageId: newTaskStageId || null,
      name: newTaskName.trim(),
      estimatedHours: Number(newTaskHours) || 4,
      priority: newTaskPriority,
    }

    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      const created = await res.json()
      const isPre = selectedStg?.stage_name.toLowerCase().includes("pre-project") || selectedStg?.stage_name.startsWith("0.")

      const newTaskObj: WorkTask = {
        id: created?.id || crypto.randomUUID(),
        name: newTaskName.trim(),
        projectName: selectedProj?.name || "Studio Project",
        projectId: newTaskProjectId,
        stageName: selectedStg?.stage_name || "General Execution",
        stageId: newTaskStageId || undefined,
        estimatedHours: Number(newTaskHours) || 4,
        loggedHours: 0,
        status: "TODO",
        priority: newTaskPriority as any,
        assignedTo: userName,
        isPreTask: isPre,
      }

      setTasks([newTaskObj, ...tasks])
      setShowAddModal(false)
      setNewTaskName("")
    } catch (err) {
      console.error("Create task error:", err)
    } finally {
      setIsCreatingTask(false)
    }
  }

  // Filter Tasks by Project, Status, Priority & Search
  const filteredTasks = useMemo(() => {
    return tasks.filter(task => {
      // 1. Project Filter
      if (selectedProjectId !== "ALL" && task.projectId !== selectedProjectId) {
        return false
      }

      // 2. Search query filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        const match =
          task.name.toLowerCase().includes(q) ||
          task.projectName.toLowerCase().includes(q) ||
          task.stageName.toLowerCase().includes(q)
        if (!match) return false
      }

      // 3. Priority filter
      if (selectedPriority !== "ALL" && task.priority !== selectedPriority) {
        return false
      }

      // 4. Status tab filter
      switch (activeFilter) {
        case "PRE_TASKS":
          return !!task.isPreTask
        case "IN_PROGRESS":
          return task.status === "IN_PROGRESS"
        case "TODO":
          return task.status === "TODO"
        case "NEEDS_REVIEW":
          return task.status === "IN_REVIEW"
        case "DONE":
          return task.status === "DONE"
        default:
          return true
      }
    })
  }, [tasks, selectedProjectId, searchQuery, selectedPriority, activeFilter])

  // Compute Task counts per Project
  const projectTaskCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    tasks.forEach(t => {
      counts[t.projectId] = (counts[t.projectId] || 0) + 1
    })
    return counts
  }, [tasks])

  const activeRunningTask = tasks.find(t => t.id === activeTimerTaskId)
  const availableStagesForProject = stages.filter(s => s.project_id === newTaskProjectId)

  return (
    <div className="space-y-6 animate-fade-in">
      {/* ── TOP HEADER & QUICK ACTIONS ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
            <CheckSquare className="h-6 w-6 text-primary" /> Work &amp; Task Workspace
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Single-click execution · Start stopwatches, edit deliverables, manage checklists, and filter tasks across all studio projects.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <Button
            onClick={() => setShowAddModal(true)}
            size="sm"
            className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs flex items-center gap-1.5 shadow-md"
          >
            <Plus className="h-4 w-4" /> + Quick Add Task
          </Button>

          <div className="flex items-center p-1 bg-slate-900 border border-slate-800 rounded-xl">
            <button
              type="button"
              onClick={() => setViewMode("LIST")}
              className={cn(
                "p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-all",
                viewMode === "LIST" ? "bg-primary text-primary-foreground font-bold shadow-sm" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <LayoutList className="h-3.5 w-3.5" /> List
            </button>
            <button
              type="button"
              onClick={() => setViewMode("BOARD")}
              className={cn(
                "p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-all",
                viewMode === "BOARD" ? "bg-primary text-primary-foreground font-bold shadow-sm" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Kanban className="h-3.5 w-3.5" /> Board
            </button>
          </div>
        </div>
      </div>

      {/* ── PERSISTENT ACTIVE TIMER STRIP ── */}
      {activeRunningTask && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/20 via-slate-900 to-slate-900 border border-amber-500/40 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fade-in">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary/20 flex items-center justify-center text-primary shrink-0">
              <Clock className={cn("h-5 w-5", isTimerRunning && "animate-spin-slow")} />
            </div>
            <div>
              <span className="text-[10px] font-mono font-bold uppercase text-amber-400">Live Time Log:</span>
              <p className="text-xs font-bold text-foreground">
                {activeRunningTask.name}{" "}
                <span className="text-muted-foreground font-normal">({activeRunningTask.projectName})</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 self-end sm:self-auto">
            <span className="text-xl font-mono font-black text-primary">{formatTimer(timerSeconds)}</span>
            <div className="flex items-center gap-1.5">
              <Button size="sm" variant="outline" onClick={handleToggleTimer} className="h-8 text-xs px-3 font-semibold bg-slate-900 border-slate-700">
                {isTimerRunning ? <Pause className="h-3.5 w-3.5 mr-1 text-amber-400" /> : <Play className="h-3.5 w-3.5 mr-1 text-emerald-400" />}
                {isTimerRunning ? "Pause" : "Resume"}
              </Button>
              <Button size="sm" variant="destructive" onClick={handleStopTimer} className="h-8 text-xs px-3 font-semibold">
                <Square className="h-3.5 w-3.5 mr-1 fill-white" /> Stop &amp; Save Hours
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ── MULTI-DIMENSIONAL FILTER PANEL: PROJECT, STATUS, SEARCH & PRIORITY ── */}
      <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 shadow-md">
        {/* Row 1: Project Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs hide-scrollbar">
          <span className="text-[11px] font-mono uppercase text-muted-foreground font-bold shrink-0 flex items-center gap-1 mr-1">
            <FolderKanban className="h-3.5 w-3.5 text-primary" /> Project:
          </span>
          <button
            type="button"
            onClick={() => setSelectedProjectId("ALL")}
            className={cn(
              "px-3 py-1 rounded-xl text-xs font-semibold shrink-0 transition-all flex items-center gap-1.5",
              selectedProjectId === "ALL"
                ? "bg-primary text-primary-foreground font-bold shadow"
                : "bg-slate-950 text-muted-foreground hover:text-foreground border border-slate-800"
            )}
          >
            All Projects ({tasks.length})
          </button>
          {projects.map(p => {
            const count = projectTaskCounts[p.id] || 0
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedProjectId(p.id)}
                className={cn(
                  "px-3 py-1 rounded-xl text-xs font-semibold shrink-0 transition-all flex items-center gap-1.5",
                  selectedProjectId === p.id
                    ? "bg-primary text-primary-foreground font-bold shadow"
                    : "bg-slate-950 text-muted-foreground hover:text-foreground border border-slate-800"
                )}
              >
                <span>{p.name}</span>
                <span className="text-[10px] opacity-75 font-mono">({count})</span>
              </button>
            )
          })}
        </div>

        {/* Row 2: Status Filter Tabs & Search & Priority */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-800/80">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 text-xs">
            {[
              { key: "ALL", label: `All (${tasks.length})` },
              { key: "PRE_TASKS", label: `⚡ Pre-Tasks (${tasks.filter(t => t.isPreTask).length})` },
              { key: "IN_PROGRESS", label: `In Progress (${tasks.filter(t => t.status === "IN_PROGRESS").length})` },
              { key: "TODO", label: `To Do (${tasks.filter(t => t.status === "TODO").length})` },
              { key: "NEEDS_REVIEW", label: `In Review (${tasks.filter(t => t.status === "IN_REVIEW").length})` },
              { key: "DONE", label: `Done (${tasks.filter(t => t.status === "DONE").length})` },
            ].map(tab => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveFilter(tab.key as any)}
                className={cn(
                  "px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-all",
                  activeFilter === tab.key
                    ? "bg-slate-800 text-foreground font-bold border border-slate-700 shadow-sm"
                    : "text-muted-foreground hover:bg-slate-950 hover:text-foreground"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <select
              value={selectedPriority}
              onChange={e => setSelectedPriority(e.target.value)}
              className="h-8 bg-slate-950 border border-slate-800 rounded-xl px-2.5 text-xs text-foreground cursor-pointer"
            >
              <option value="ALL">All Priorities</option>
              <option value="URGENT">P1 / Urgent</option>
              <option value="HIGH">P2 / High</option>
              <option value="NORMAL">P3 / Normal</option>
            </select>

            <div className="relative w-full sm:w-56">
              <Search className="h-3.5 w-3.5 absolute left-2.5 top-2.5 text-muted-foreground" />
              <Input
                placeholder="Search tasks…"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="pl-8 h-8 text-xs bg-slate-950 border-slate-800"
              />
            </div>
          </div>
        </div>
      </div>

      {/* ── VIEW 1: LIST VIEW ── */}
      {viewMode === "LIST" ? (
        <Card className="border-slate-800 bg-slate-900/80 shadow-lg overflow-hidden">
          <CardContent className="p-0">
            {filteredTasks.length === 0 ? (
              <div className="py-16 text-center text-xs text-muted-foreground space-y-2">
                <CheckSquare className="h-8 w-8 text-primary/40 mx-auto" />
                <p className="font-bold text-foreground text-sm">No tasks matching current filter</p>
                <p className="text-xs">Adjust your project selection, clear filters, or add a new task.</p>
                <Button size="sm" onClick={() => { setSelectedProjectId("ALL"); setActiveFilter("ALL"); setSearchQuery("") }} variant="outline" className="text-xs mt-2">
                  Clear Filters
                </Button>
              </div>
            ) : (
              <div className="divide-y divide-slate-800/60">
                {filteredTasks.map(task => {
                  const isExpanded = expandedTaskId === task.id
                  const isCurrentTiming = activeTimerTaskId === task.id && isTimerRunning
                  const isDone = task.status === "DONE"

                  return (
                    <div key={task.id} className="transition-colors hover:bg-slate-800/20">
                      {/* Main Task Row */}
                      <div className="p-4 flex items-center justify-between gap-3">
                        {/* Multi-Select Checkbox */}
                        <input
                          type="checkbox"
                          checked={selectedTaskIds.includes(task.id)}
                          onChange={() => handleToggleSelectTask(task.id)}
                          className="h-4 w-4 rounded border-slate-700 bg-slate-950 text-primary focus:ring-0 cursor-pointer shrink-0"
                        />

                        {/* Left: Expand Arrow & Task Title */}
                        <div className="flex items-center gap-3 truncate flex-1">
                          <button
                            type="button"
                            onClick={() => setExpandedTaskId(isExpanded ? null : task.id)}
                            className="p-1 rounded hover:bg-slate-800 text-muted-foreground hover:text-foreground shrink-0"
                          >
                            {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                          </button>

                          <div className="space-y-1 truncate flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span
                                className={cn(
                                  "font-bold text-xs truncate cursor-pointer hover:text-primary transition-colors",
                                  isDone ? "line-through text-muted-foreground" : "text-foreground"
                                )}
                                onClick={() => handleOpenTaskDetail(task)}
                              >
                                {task.name}
                              </span>
                              {task.isPreTask && (
                                <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/40 text-[9px] font-bold px-1.5 py-0">
                                  ⚡ PRE-TASK
                                </Badge>
                              )}
                              <Badge variant="outline" className="text-[10px] border-slate-700 text-muted-foreground font-mono">
                                {task.projectName}
                              </Badge>
                            </div>
                            <p className="text-[11px] text-muted-foreground">
                              Stage: <span className="text-slate-300 font-medium">{task.stageName}</span> • Assigned: {task.assignedTo}
                            </p>
                          </div>
                        </div>

                        {/* Right: Actions, Edit/Details Drawer Button, Timer & Status */}
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-xs font-mono text-muted-foreground hidden md:inline">
                            {task.loggedHours}h / {task.estimatedHours}h
                          </span>

                          <select
                            value={task.status}
                            onChange={e => handleStatusChange(task.id, e.target.value as any)}
                            className={cn(
                              "bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-xs font-semibold cursor-pointer",
                              isDone ? "text-emerald-400 border-emerald-500/40" : "text-foreground"
                            )}
                          >
                            <option value="TODO">To Do</option>
                            <option value="IN_PROGRESS">In Progress</option>
                            <option value="IN_REVIEW">In Review</option>
                            <option value="DONE">Done</option>
                            <option value="BLOCKED">Blocked</option>
                          </select>

                          {/* Details / Edit Button */}
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleOpenTaskDetail(task)}
                            className="h-8 px-2.5 text-xs font-semibold border-slate-700 bg-slate-900 hover:bg-slate-800 hover:text-primary"
                          >
                            <Edit2 className="h-3 w-3 mr-1" /> Details
                          </Button>

                          {/* 1-Click Timer Button */}
                          <Button
                            size="sm"
                            variant={isCurrentTiming ? "destructive" : "outline"}
                            onClick={() => (isCurrentTiming ? handleStopTimer() : handleStartTimer(task))}
                            className={cn(
                              "h-8 px-2.5 text-xs font-semibold border-slate-700",
                              isCurrentTiming ? "bg-red-500/20 text-red-400 border-red-500/40" : "hover:bg-slate-800"
                            )}
                          >
                            {isCurrentTiming ? (
                              <Square className="h-3 w-3 fill-current mr-1" />
                            ) : (
                              <Play className="h-3 w-3 text-emerald-400 mr-1" />
                            )}
                            {isCurrentTiming ? "Stop" : "Time"}
                          </Button>
                        </div>
                      </div>

                      {/* Expanded Subtasks & Microtasks Checklist */}
                      {isExpanded && (
                        <div className="bg-slate-950/80 p-4 border-t border-slate-800/80 space-y-3 animate-fade-in text-xs">
                          {(!task.subtasks || task.subtasks.length === 0) ? (
                            <p className="text-muted-foreground text-xs">No sub-tasks attached. Click &quot;Details&quot; to manage checklist.</p>
                          ) : (
                            <div className="space-y-2">
                              <p className="font-bold text-foreground text-xs">Subtasks &amp; Deliverable Checklist:</p>
                              {task.subtasks.map(sub => (
                                <div key={sub.id} className="space-y-1 pl-2 border-l border-slate-800">
                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => handleToggleSubtask(task.id, sub.id)}
                                      className="text-muted-foreground hover:text-foreground"
                                    >
                                      {sub.isDone ? (
                                        <CheckSquare className="h-4 w-4 text-emerald-400" />
                                      ) : (
                                        <Square className="h-4 w-4 text-muted-foreground" />
                                      )}
                                    </button>
                                    <span className={cn(sub.isDone ? "line-through text-muted-foreground" : "text-slate-300 font-medium")}>
                                      {sub.name}
                                    </span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                          <div className="pt-2 flex items-center gap-4">
                            <button
                              type="button"
                              onClick={() => handleOpenTaskDetail(task)}
                              className="text-primary hover:underline text-xs font-semibold flex items-center gap-1"
                            >
                              <Edit2 className="h-3 w-3" /> Edit Full Task &amp; Checklist
                            </button>
                            <Link href={`/dashboard/projects/${task.projectId}`} className="text-muted-foreground hover:text-foreground text-xs flex items-center gap-1">
                              Open Project Workspace <ArrowRight className="h-3 w-3" />
                            </Link>
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        /* ── VIEW 2: BOARD (KANBAN) VIEW ── */
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[
            { status: "TODO", label: "To Do", color: "border-slate-700" },
            { status: "IN_PROGRESS", label: "In Progress", color: "border-primary/40" },
            { status: "IN_REVIEW", label: "In Review", color: "border-amber-500/40" },
            { status: "DONE", label: "Done", color: "border-emerald-500/40" },
          ].map(col => {
            const colTasks = filteredTasks.filter(t => t.status === col.status)
            return (
              <div key={col.status} className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                  <h3 className="font-bold text-xs text-foreground uppercase tracking-wider">{col.label}</h3>
                  <Badge variant="outline" className="text-[10px] font-mono border-slate-700">
                    {colTasks.length}
                  </Badge>
                </div>

                <div className="space-y-2.5 min-h-[300px]">
                  {colTasks.map(task => (
                    <Card key={task.id} className="border-slate-800 bg-slate-950 p-3 shadow-md space-y-2">
                      <div className="space-y-1">
                        <span
                          onClick={() => handleOpenTaskDetail(task)}
                          className="font-semibold text-xs text-foreground block cursor-pointer hover:text-primary"
                        >
                          {task.name}
                        </span>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[10px] text-primary font-mono">{task.projectName}</span>
                          {task.isPreTask && (
                            <span className="text-[9px] bg-amber-500/20 text-amber-400 px-1 rounded font-bold">Pre</span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-[11px]">
                        <Button size="sm" variant="ghost" onClick={() => handleOpenTaskDetail(task)} className="h-6 text-[10px] text-muted-foreground hover:text-primary px-1.5">
                          <Edit2 className="h-3 w-3 mr-0.5" /> Details
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => handleStartTimer(task)} className="h-6 text-[10px] text-primary px-1.5">
                          <Play className="h-3 w-3 mr-0.5 text-emerald-400" /> Start
                        </Button>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* ── QUICK ADD TASK MODAL ── */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl w-full max-w-lg p-6 space-y-4 text-foreground animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="font-bold text-base flex items-center gap-2">
                  <Plus className="h-4 w-4 text-primary" /> Create New Studio Task
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">Assign to project and stage immediately.</p>
              </div>
              <button type="button" onClick={() => setShowAddModal(false)} className="text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="space-y-3.5 text-xs">
              <div>
                <Label className="text-muted-foreground block mb-1">Target Project</Label>
                <select
                  value={newTaskProjectId}
                  onChange={e => {
                    setNewTaskProjectId(e.target.value)
                    setNewTaskStageId("")
                  }}
                  required
                  className="w-full h-9 bg-slate-950 border border-slate-800 rounded-xl px-3 text-xs text-foreground"
                >
                  {projects.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.service_type || "PROJECT"})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <Label className="text-muted-foreground block mb-1">Stage / Phase (Optional)</Label>
                <select
                  value={newTaskStageId}
                  onChange={e => setNewTaskStageId(e.target.value)}
                  className="w-full h-9 bg-slate-950 border border-slate-800 rounded-xl px-3 text-xs text-foreground"
                >
                  <option value="">General Project Execution</option>
                  {availableStagesForProject.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.stage_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <Label className="text-muted-foreground block mb-1">Task Deliverable Name</Label>
                <Input
                  required
                  autoFocus
                  placeholder="e.g., Figma Token Export & Component Auto-Layout"
                  value={newTaskName}
                  onChange={e => setNewTaskName(e.target.value)}
                  className="h-9 bg-slate-950 border-slate-800 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-muted-foreground block mb-1">Estimated Hours</Label>
                  <Input
                    type="number"
                    min="0.5"
                    step="0.5"
                    value={newTaskHours}
                    onChange={e => setNewTaskHours(e.target.value)}
                    className="h-9 bg-slate-950 border-slate-800 text-xs"
                  />
                </div>
                <div>
                  <Label className="text-muted-foreground block mb-1">Priority</Label>
                  <select
                    value={newTaskPriority}
                    onChange={e => setNewTaskPriority(e.target.value)}
                    className="w-full h-9 bg-slate-950 border border-slate-800 rounded-xl px-3 text-xs text-foreground"
                  >
                    <option value="NORMAL">P3 - Normal</option>
                    <option value="HIGH">P2 - High</option>
                    <option value="URGENT">P1 - Urgent</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <Button type="button" variant="ghost" size="sm" onClick={() => setShowAddModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={isCreatingTask} className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold">
                  {isCreatingTask ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : <Plus className="h-3.5 w-3.5 mr-1" />}
                  Create &amp; Add to Feed
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── TASK DETAIL DRAWER ── */}
      {activeDrawerTaskId && (
        <TaskDetailDrawer
          taskId={activeDrawerTaskId}
          initialTaskData={activeDrawerTaskData}
          currentUserId={currentUserId}
          userName={userName}
          role={role}
          isOpen={!!activeDrawerTaskId}
          onClose={() => setActiveDrawerTaskId(null)}
          onTaskUpdated={updated => {
            setTasks(prev => prev.map(t => (t.id === updated.id ? { ...t, ...updated } : t)))
          }}
          onTaskDeleted={deletedId => {
            setTasks(prev => prev.filter(t => t.id !== deletedId))
          }}
        />
      )}

      {/* ── STICKY BULK ACTIONS BAR ── */}
      {selectedTaskIds.length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-slate-900 border border-primary/40 shadow-2xl rounded-2xl p-3 px-5 flex items-center gap-3 animate-fade-in text-xs">
          <span className="font-bold text-foreground flex items-center gap-1.5">
            <CheckSquare className="h-4 w-4 text-primary" /> {selectedTaskIds.length} tasks selected
          </span>
          <div className="h-4 w-px bg-slate-700" />
          <Button
            size="sm"
            onClick={() => handleBulkStatus("DONE")}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-7 text-xs px-2.5"
          >
            Mark Done
          </Button>
          <Button
            size="sm"
            onClick={() => handleBulkStatus("IN_PROGRESS")}
            className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold h-7 text-xs px-2.5"
          >
            In Progress
          </Button>
          <Button
            size="sm"
            onClick={() => handleBulkPriority("URGENT")}
            variant="outline"
            className="border-red-500/40 text-red-400 font-bold h-7 text-xs px-2.5 hover:bg-red-500/10"
          >
            P1 Urgent
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setSelectedTaskIds([])}
            className="h-7 text-xs text-muted-foreground hover:text-foreground"
          >
            Clear Selection
          </Button>
        </div>
      )}
    </div>
  )
}
