"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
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
} from "lucide-react"
import { cn } from "@/lib/utils"

export interface WorkTask {
  id: string
  name: string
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
  subtasks?: Array<{
    id: string
    name: string
    isDone: boolean
    microtasks?: Array<{ id: string; name: string; isDone: boolean }>
  }>
}

interface Props {
  initialTasks: WorkTask[]
  currentUserId: string
  userName: string
  role: string
}

export function WorkHubClient({ initialTasks, currentUserId, userName, role }: Props) {
  const [tasks, setTasks] = useState<WorkTask[]>(initialTasks)
  const [activeFilter, setActiveFilter] = useState<"MY_TASKS" | "IN_PROGRESS" | "NEEDS_REVIEW" | "DUE_TODAY" | "ALL">("MY_TASKS")
  const [viewMode, setViewMode] = useState<"LIST" | "BOARD">("LIST")
  const [searchQuery, setSearchQuery] = useState("")
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null)

  // Active Timer state
  const [activeTimerTaskId, setActiveTimerTaskId] = useState<string | null>("t-101")
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(true)
  const [timerSeconds, setTimerSeconds] = useState<number>(4520)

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

    // Optimistically update task logged hours
    if (runningTask) {
      setTasks(prev =>
        prev.map(t =>
          t.id === activeTimerTaskId
            ? { ...t, loggedHours: Number((t.loggedHours + hoursToAdd).toFixed(1)) }
            : t
        )
      )
    }

    // Call API to save timelog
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

  // Quick Status Toggle
  const handleStatusChange = (taskId: string, newStatus: WorkTask["status"]) => {
    setTasks(prev =>
      prev.map(t => (t.id === taskId ? { ...t, status: newStatus } : t))
    )
    // Persist status change to API
    try {
      fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      })
    } catch (_) {}
  }

  // Toggle Microtask / Subtask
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
  }

  const handleToggleMicrotask = (taskId: string, subtaskId: string, microtaskId: string) => {
    setTasks(prev =>
      prev.map(t => {
        if (t.id !== taskId || !t.subtasks) return t
        const updatedSubs = t.subtasks.map(s => {
          if (s.id !== subtaskId || !s.microtasks) return s
          const updatedMicros = s.microtasks.map(m =>
            m.id === microtaskId ? { ...m, isDone: !m.isDone } : m
          )
          return { ...s, microtasks: updatedMicros }
        })
        return { ...t, subtasks: updatedSubs }
      })
    )
  }

  // Filter Tasks
  const filteredTasks = tasks.filter(task => {
    // Search query filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      const match =
        task.name.toLowerCase().includes(q) ||
        task.projectName.toLowerCase().includes(q) ||
        task.stageName.toLowerCase().includes(q)
      if (!match) return false
    }

    // Category filter
    switch (activeFilter) {
      case "MY_TASKS":
        return task.assignedTo.toLowerCase().includes(userName.toLowerCase()) || task.status !== "DONE"
      case "IN_PROGRESS":
        return task.status === "IN_PROGRESS"
      case "NEEDS_REVIEW":
        return task.status === "IN_REVIEW"
      case "DUE_TODAY":
        return task.priority === "URGENT" || task.status === "IN_PROGRESS"
      default:
        return true
    }
  })

  const activeRunningTask = tasks.find(t => t.id === activeTimerTaskId)

  return (
    <div className="space-y-6 animate-fade-in">
      {/* ── TOP BANNER & VIEW SWITCHER ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <CheckSquare className="h-6 w-6 text-primary" /> Work Workspace
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Single-click execution · Start timers, complete tasks, and manage deliverables without switching screens.
          </p>
        </div>

        {/* View Mode & Filter Controls */}
        <div className="flex items-center gap-2 flex-wrap">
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
        <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-500/20 via-slate-900 to-slate-900 border border-amber-500/40 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-primary/20 flex items-center justify-center text-primary shrink-0">
              <Clock className={cn("h-4 w-4", isTimerRunning && "animate-spin-slow")} />
            </div>
            <div>
              <span className="text-[10px] font-mono font-bold uppercase text-amber-400">Timing:</span>
              <p className="text-xs font-bold text-foreground">
                {activeRunningTask.name}{" "}
                <span className="text-muted-foreground font-normal">({activeRunningTask.projectName})</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 self-end sm:self-auto">
            <span className="text-lg font-mono font-black text-primary">{formatTimer(timerSeconds)}</span>
            <div className="flex items-center gap-1.5">
              <Button size="sm" variant="outline" onClick={handleToggleTimer} className="h-7 text-xs px-2.5 font-semibold">
                {isTimerRunning ? <Pause className="h-3 w-3 mr-1 text-amber-400" /> : <Play className="h-3 w-3 mr-1 text-emerald-400" />}
                {isTimerRunning ? "Pause" : "Resume"}
              </Button>
              <Button size="sm" variant="destructive" onClick={handleStopTimer} className="h-7 text-xs px-2.5 font-semibold">
                <Square className="h-3 w-3 mr-1 fill-white" /> Stop &amp; Log
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ── FILTER PILLS & SEARCH ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {[
            { key: "MY_TASKS", label: "My Tasks" },
            { key: "IN_PROGRESS", label: "In Progress" },
            { key: "NEEDS_REVIEW", label: "Needs Review" },
            { key: "DUE_TODAY", label: "Due Today" },
            { key: "ALL", label: "All Work" },
          ].map(tab => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveFilter(tab.key as any)}
              className={cn(
                "px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all",
                activeFilter === tab.key
                  ? "bg-slate-800 text-foreground font-bold border border-slate-700 shadow-sm"
                  : "text-muted-foreground hover:bg-slate-900 hover:text-foreground"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <Input
          placeholder="Filter tasks or projects..."
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          className="w-full sm:w-60 h-8 text-xs bg-slate-950 border-slate-800"
        />
      </div>

      {/* ── VIEW 1: LIST VIEW WITH PROGRESSIVE DISCLOSURE ── */}
      {viewMode === "LIST" ? (
        <Card className="border-slate-800 bg-slate-900/80 shadow-lg overflow-hidden">
          <CardContent className="p-0">
            {filteredTasks.length === 0 ? (
              <div className="py-12 text-center text-xs text-muted-foreground space-y-1">
                <p className="font-semibold text-foreground">No tasks match this filter</p>
                <p className="text-[11px]">All clear! Switch filters or create a new task.</p>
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
                        {/* Left: Expand Arrow & Task Title */}
                        <div className="flex items-center gap-3 truncate">
                          <button
                            type="button"
                            onClick={() => setExpandedTaskId(isExpanded ? null : task.id)}
                            className="p-1 rounded hover:bg-slate-800 text-muted-foreground hover:text-foreground shrink-0"
                          >
                            {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                          </button>

                          <div className="space-y-1 truncate">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span
                                className={cn(
                                  "font-bold text-xs truncate cursor-pointer hover:text-primary transition-colors",
                                  isDone ? "line-through text-muted-foreground" : "text-foreground"
                                )}
                                onClick={() => setExpandedTaskId(isExpanded ? null : task.id)}
                              >
                                {task.name}
                              </span>

                              <Link href={`/dashboard/projects/${task.projectId}`}>
                                <Badge variant="outline" className="text-[10px] font-mono hover:border-primary shrink-0">
                                  {task.projectName}
                                </Badge>
                              </Link>

                              <Badge
                                variant={task.priority === "URGENT" ? "destructive" : "secondary"}
                                className="text-[9px] px-1.5 py-0 h-3.5 font-bold shrink-0"
                              >
                                {task.priority}
                              </Badge>
                            </div>

                            <p className="text-[11px] text-muted-foreground flex items-center gap-2">
                              <span>Stage: {task.stageName}</span>
                              <span>•</span>
                              <span>Assigned: {task.assignedTo}</span>
                              <span>•</span>
                              <span className="font-mono">{task.loggedHours}h / {task.estimatedHours}h</span>
                            </p>
                          </div>
                        </div>

                        {/* Right: Status Selector & 1-Click Timer */}
                        <div className="flex items-center gap-2 shrink-0">
                          {/* Quick Status Dropdown */}
                          <select
                            value={task.status}
                            onChange={e => handleStatusChange(task.id, e.target.value as any)}
                            className="h-7 text-[10px] rounded-lg bg-slate-950 border border-slate-800 px-2 font-semibold text-foreground outline-none"
                          >
                            <option value="TODO">To Do</option>
                            <option value="IN_PROGRESS">In Progress</option>
                            <option value="IN_REVIEW">In Review</option>
                            <option value="DONE">Done</option>
                            <option value="BLOCKED">Blocked</option>
                          </select>

                          {/* 1-Click Timer Button */}
                          {isCurrentTiming ? (
                            <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30 font-mono text-[10px] h-7 px-2.5 animate-pulse">
                              Timing
                            </Badge>
                          ) : isDone ? (
                            <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 text-[10px] h-7 px-2.5">
                              Completed
                            </Badge>
                          ) : (
                            <Button
                              size="sm"
                              onClick={() => handleStartTimer(task)}
                              className="h-7 text-[10px] font-semibold bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm flex items-center gap-1 px-2.5"
                            >
                              <Play className="h-3 w-3 fill-current" /> Start
                            </Button>
                          )}
                        </div>
                      </div>

                      {/* ── PROGRESSIVE DISCLOSURE: SUBTASKS & MICROTASKS ── */}
                      {isExpanded && (
                        <div className="px-12 pb-4 pt-1 bg-slate-950/40 border-t border-slate-800/40 space-y-3 animate-fade-in text-xs">
                          {task.subtasks && task.subtasks.length > 0 ? (
                            <div className="space-y-2">
                              <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                                Subtasks &amp; Microtask Checklist:
                              </p>
                              {task.subtasks.map(sub => (
                                <div key={sub.id} className="space-y-1.5 pl-2 border-l-2 border-slate-800">
                                  <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={sub.isDone}
                                      onChange={() => handleToggleSubtask(task.id, sub.id)}
                                      className="rounded border-slate-700 bg-slate-900 text-primary focus:ring-0"
                                    />
                                    <span className={cn(sub.isDone && "line-through text-muted-foreground")}>
                                      {sub.name}
                                    </span>
                                  </label>

                                  {/* Microtasks */}
                                  {sub.microtasks && (
                                    <div className="pl-6 space-y-1">
                                      {sub.microtasks.map(micro => (
                                        <label key={micro.id} className="flex items-center gap-2 cursor-pointer text-[11px] text-muted-foreground">
                                          <input
                                            type="checkbox"
                                            checked={micro.isDone}
                                            onChange={() => handleToggleMicrotask(task.id, sub.id, micro.id)}
                                            className="rounded border-slate-800 bg-slate-950 text-primary focus:ring-0 h-3 w-3"
                                          />
                                          <span className={cn(micro.isDone && "line-through opacity-60")}>
                                            {micro.name}
                                          </span>
                                        </label>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-[11px] text-muted-foreground">No subtasks defined. Log time or toggle status above.</p>
                          )}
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
        /* ── VIEW 2: COMPACT BOARD VIEW ── */
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {(["TODO", "IN_PROGRESS", "IN_REVIEW", "DONE"] as const).map(colStatus => {
            const colTasks = filteredTasks.filter(t => t.status === colStatus)
            const colLabels: Record<string, string> = {
              TODO: "To Do",
              IN_PROGRESS: "In Progress",
              IN_REVIEW: "Needs Review",
              DONE: "Completed",
            }

            return (
              <div key={colStatus} className="space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                  <span className="text-xs font-bold text-foreground">{colLabels[colStatus]}</span>
                  <Badge variant="outline" className="font-mono text-[10px]">
                    {colTasks.length}
                  </Badge>
                </div>

                <div className="space-y-2.5">
                  {colTasks.map(task => (
                    <Card key={task.id} className="border-slate-800 bg-slate-900/80 p-3 space-y-2 shadow-sm">
                      <div className="space-y-1">
                        <Link href={`/dashboard/projects/${task.projectId}`} className="text-[10px] text-primary hover:underline font-mono block">
                          {task.projectName}
                        </Link>
                        <h4 className="text-xs font-bold text-foreground leading-tight">{task.name}</h4>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-800/60 text-[10px]">
                        <span className="text-muted-foreground font-mono">{task.loggedHours}h / {task.estimatedHours}h</span>
                        {task.status !== "DONE" && (
                          <Button
                            size="sm"
                            onClick={() => handleStartTimer(task)}
                            className="h-6 px-2 text-[9px] bg-primary text-primary-foreground font-semibold"
                          >
                            <Play className="h-2.5 w-2.5 mr-1 fill-current" /> Start
                          </Button>
                        )}
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
