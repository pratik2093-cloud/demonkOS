"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  CheckCircle2,
  Clock,
  ListTodo,
  AlertCircle,
  Search,
  Filter,
  ArrowRight,
  ArrowLeft,
  Loader2,
  Layers,
} from "lucide-react"
import { cn } from "@/lib/utils"
import Link from "next/link"

export interface StudioTask {
  id: string
  project_id: string
  stage_id: string | null
  name: string
  description: string | null
  status: "TODO" | "IN_PROGRESS" | "IN_REVIEW" | "DONE"
  priority: "P1" | "P2" | "P3"
  estimated_hours: number
  sort_order: number
  projects?: { id: string; name: string; service_type: string } | null
  project_stages?: { stage_name: string } | null
  subtasks?: { id: string; name: string; is_done: boolean }[]
}

interface ProjectOption {
  id: string
  name: string
}

interface TaskKanbanProps {
  initialTasks: StudioTask[]
  projects: ProjectOption[]
  role: string
}

const TASK_COLUMNS: { id: StudioTask["status"]; label: string; color: string; bg: string }[] = [
  { id: "TODO", label: "To Do", color: "text-slate-400", bg: "bg-slate-500/10 border-slate-500/30" },
  { id: "IN_PROGRESS", label: "In Progress", color: "text-blue-400", bg: "bg-blue-500/10 border-blue-500/30" },
  { id: "IN_REVIEW", label: "In Review", color: "text-amber-400", bg: "bg-amber-500/10 border-amber-500/30" },
  { id: "DONE", label: "Completed", color: "text-emerald-400", bg: "bg-emerald-500/10 border-emerald-500/30" },
]

export function TaskKanbanClient({ initialTasks, projects, role }: TaskKanbanProps) {
  const [tasks, setTasks] = useState<StudioTask[]>(initialTasks)
  const [filterProject, setFilterProject] = useState("")
  const [filterPriority, setFilterPriority] = useState("")
  const [searchTerm, setSearchTerm] = useState("")
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null)

  const handleStatusChange = async (taskId: string, newStatus: StudioTask["status"]) => {
    setUpdatingTaskId(taskId)
    // Optimistic UI update
    setTasks(prev => prev.map(t => (t.id === taskId ? { ...t, status: newStatus } : t)))

    try {
      await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      })
    } catch (err) {
      console.error("Failed to update task status", err)
    } finally {
      setUpdatingTaskId(null)
    }
  }

  const filteredTasks = tasks.filter(t => {
    if (filterProject && t.project_id !== filterProject) return false
    if (filterPriority && t.priority !== filterPriority) return false
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase()
      const matchName = t.name.toLowerCase().includes(q)
      const matchProj = t.projects?.name.toLowerCase().includes(q)
      const matchStage = t.project_stages?.stage_name.toLowerCase().includes(q)
      if (!matchName && !matchProj && !matchStage) return false
    }
    return true
  })

  return (
    <div className="space-y-4">
      {/* Search and Filters Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 rounded-xl bg-card border border-border/40">
        <div className="flex items-center gap-2 flex-1 w-full sm:w-auto">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="h-3.5 w-3.5 absolute left-2.5 top-2.5 text-muted-foreground" />
            <Input
              placeholder="Search tasks across studio..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="h-8 pl-8 text-xs bg-background"
            />
          </div>

          <select
            value={filterProject}
            onChange={e => setFilterProject(e.target.value)}
            className="h-8 rounded-md border border-input bg-background px-2.5 py-1 text-xs shadow-sm"
          >
            <option value="">All Projects ({projects.length})</option>
            {projects.map(p => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <select
            value={filterPriority}
            onChange={e => setFilterPriority(e.target.value)}
            className="h-8 rounded-md border border-input bg-background px-2.5 py-1 text-xs shadow-sm"
          >
            <option value="">All Priorities</option>
            <option value="P1">P1 (Urgent / Critical)</option>
            <option value="P2">P2 (Standard)</option>
            <option value="P3">P3 (Low)</option>
          </select>
        </div>

        <div className="text-xs font-mono text-muted-foreground">
          Showing <span className="font-bold text-foreground">{filteredTasks.length}</span> tasks
        </div>
      </div>

      {/* 4-Column Task Board */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {TASK_COLUMNS.map(col => {
          const colTasks = filteredTasks.filter(t => t.status === col.id)
          const colHours = colTasks.reduce((s, t) => s + Number(t.estimated_hours || 0), 0)

          return (
            <div key={col.id} className="flex flex-col rounded-2xl bg-muted/20 border border-border/40 p-3 space-y-3 min-h-[500px]">
              {/* Column Header */}
              <div className="flex items-center justify-between pb-2 border-b border-border/30">
                <div className="flex items-center gap-2">
                  <span className={cn("text-xs font-bold uppercase tracking-wider", col.color)}>
                    {col.label}
                  </span>
                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 font-mono font-bold">
                    {colTasks.length}
                  </Badge>
                </div>
                <span className="text-[11px] font-mono text-muted-foreground">{colHours}h</span>
              </div>

              {/* Task Cards */}
              <div className="space-y-2.5 flex-1 overflow-y-auto max-h-[calc(100vh-280px)] pr-0.5">
                {colTasks.length === 0 ? (
                  <div className="py-10 text-center text-xs text-muted-foreground border-2 border-dashed border-border/30 rounded-xl">
                    No tasks in {col.label}
                  </div>
                ) : (
                  colTasks.map(task => {
                    const isUpdating = updatingTaskId === task.id
                    const subtasksDone = task.subtasks?.filter(st => st.is_done).length || 0
                    const totalSubtasks = task.subtasks?.length || 0

                    return (
                      <Card
                        key={task.id}
                        className={cn(
                          "glass border-border/50 hover:border-primary/50 transition-all duration-200 shadow-sm group",
                          isUpdating && "opacity-60 pointer-events-none"
                        )}
                      >
                        <CardContent className="p-3.5 space-y-2.5">
                          {/* Project Name Badge & Priority */}
                          <div className="flex items-start justify-between gap-1.5">
                            <Link
                              href={`/dashboard/projects/${task.project_id}/tasks`}
                              className="text-[10px] font-bold text-primary hover:underline truncate block max-w-[170px]"
                              title={task.projects?.name}
                            >
                              {task.projects?.name || "Project"}
                            </Link>

                            <Badge
                              variant={
                                task.priority === "P1"
                                  ? "destructive"
                                  : task.priority === "P2"
                                  ? "warning"
                                  : "secondary"
                              }
                              className="text-[9px] px-1.5 py-0 h-4 font-mono font-bold shrink-0"
                            >
                              {task.priority}
                            </Badge>
                          </div>

                          {/* Stage Name */}
                          {task.project_stages?.stage_name && (
                            <span className="text-[10px] text-muted-foreground font-medium block truncate">
                              📁 {task.project_stages.stage_name}
                            </span>
                          )}

                          {/* Task Title */}
                          <p className="text-xs font-semibold text-foreground leading-snug">
                            {task.name}
                          </p>

                          {/* Description if present */}
                          {task.description && (
                            <p className="text-[11px] text-muted-foreground line-clamp-2 leading-tight">
                              {task.description}
                            </p>
                          )}

                          {/* Subtasks Progress */}
                          {totalSubtasks > 0 && (
                            <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground pt-1 border-t border-border/20">
                              <ListTodo className="h-3 w-3 text-primary" />
                              <span>{subtasksDone}/{totalSubtasks} subtasks done</span>
                            </div>
                          )}

                          {/* Card Footer: Hours + Fast Status Mover */}
                          <div className="flex items-center justify-between pt-2 border-t border-border/30 text-[11px]">
                            <div className="flex items-center gap-1 text-muted-foreground font-mono">
                              <Clock className="h-3 w-3" />
                              <span>{task.estimated_hours}h</span>
                            </div>

                            {/* Status Mover Buttons */}
                            <div className="flex items-center gap-1">
                              {col.id !== "TODO" && (
                                <button
                                  onClick={() => {
                                    const prev =
                                      col.id === "DONE"
                                        ? "IN_REVIEW"
                                        : col.id === "IN_REVIEW"
                                        ? "IN_PROGRESS"
                                        : "TODO"
                                    handleStatusChange(task.id, prev)
                                  }}
                                  className="p-1 rounded bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground text-[10px]"
                                  title="Move Left"
                                >
                                  <ArrowLeft className="h-3 w-3" />
                                </button>
                              )}

                              {col.id !== "DONE" && (
                                <button
                                  onClick={() => {
                                    const next =
                                      col.id === "TODO"
                                        ? "IN_PROGRESS"
                                        : col.id === "IN_PROGRESS"
                                        ? "IN_REVIEW"
                                        : "DONE"
                                    handleStatusChange(task.id, next)
                                  }}
                                  className="p-1 rounded bg-primary/20 hover:bg-primary text-primary hover:text-primary-foreground text-[10px] transition-colors"
                                  title="Move Right"
                                >
                                  <ArrowRight className="h-3 w-3" />
                                </button>
                              )}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    )
                  })
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
