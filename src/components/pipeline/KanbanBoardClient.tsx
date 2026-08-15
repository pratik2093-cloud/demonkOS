"use client"

import { useState, useCallback } from "react"
import Link from "next/link"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { formatINR } from "@/lib/pricing"
import { Clock, User, AlertTriangle, CheckCircle2, Circle, MoveRight } from "lucide-react"
import { cn } from "@/lib/utils"

// ── Constants ──────────────────────────────────────────────────
const PIPELINE_STAGES = [
  { id: "LEAD",         label: "Lead",       color: "hsl(217 91% 60%)" },
  { id: "DISCOVERY",    label: "Discovery",  color: "hsl(280 65% 60%)" },
  { id: "STRATEGY",     label: "Strategy",   color: "hsl(200 80% 55%)" },
  { id: "CONCEPT",      label: "Concept",    color: "hsl(38 92% 50%)" },
  { id: "DESIGN",       label: "Design",     color: "hsl(24 100% 55%)" },
  { id: "IN_REVIEW",    label: "In Review",  color: "hsl(45 93% 47%)" },
  { id: "APPROVED",     label: "Approved",   color: "hsl(142 71% 45%)" },
  { id: "DELIVERED",    label: "Delivered",  color: "hsl(160 60% 45%)" },
]

// Map existing DB status values to Kanban columns
const STATUS_TO_STAGE: Record<string, string> = {
  DRAFT: "LEAD", ACTIVE: "DESIGN", IN_REVIEW: "IN_REVIEW",
  COMPLETED: "DELIVERED", ON_HOLD: "STRATEGY",
  LEAD: "LEAD", DISCOVERY: "DISCOVERY", STRATEGY: "STRATEGY",
  CONCEPT: "CONCEPT", DESIGN: "DESIGN", APPROVED: "APPROVED", DELIVERED: "DELIVERED",
}

interface Project {
  id: string; name: string; service_type: string; status: string
  quoted_price: number; floor_price: number
  start_date: string | null; end_date: string | null; client_id: string | null
}
interface Task    { id: string; project_id: string; status: string; estimated_hours: number }
interface Timelog { project_id: string; hours_logged: number }
interface Client  { id: string; name: string }

interface Props {
  initialProjects: Project[]; clients: Client[]
  tasks: Task[]; timelogs: Timelog[]
  role: string; currentUserId: string
}

function healthColor(logged: number, estimated: number, hasBlocked: boolean) {
  if (hasBlocked) return "text-[hsl(0_84%_60%)]"
  if (estimated === 0) return "text-muted-foreground"
  const overage = (logged - estimated) / estimated
  if (overage > 0.2) return "text-[hsl(0_84%_60%)]"
  if (overage > 0.1) return "text-[hsl(38_92%_50%)]"
  return "text-[hsl(142_71%_45%)]"
}

function HealthDot({ color }: { color: string }) {
  return <div className={cn("h-2 w-2 rounded-full shrink-0", color.replace("text-", "bg-").replace("[", "[").replace("]", "]"))}
    style={{ backgroundColor: color.startsWith("text-[") ? color.replace("text-[", "").replace("]", "") : undefined }} />
}

export function KanbanBoardClient({ initialProjects, clients, tasks, timelogs, role }: Props) {
  const [projects, setProjects] = useState<Project[]>(initialProjects)
  const [dragging, setDragging] = useState<string | null>(null)
  const [dragOver, setDragOver]  = useState<string | null>(null)

  const canEdit = ["DIRECTOR", "PM"].includes(role)

  // Helper lookups
  const clientMap = Object.fromEntries(clients.map(c => [c.id, c.name]))

  const getProjectStage = (p: Project) => STATUS_TO_STAGE[p.status] ?? "LEAD"

  const getProjectMetrics = (projectId: string) => {
    const projectTasks = tasks.filter(t => t.project_id === projectId)
    const total = projectTasks.length
    const done  = projectTasks.filter(t => t.status === "DONE").length
    const blocked = projectTasks.filter(t => t.status === "BLOCKED").length
    const estHrs = projectTasks.reduce((s, t) => s + Number(t.estimated_hours), 0)
    const loggedHrs = timelogs.filter(t => t.project_id === projectId).reduce((s, t) => s + Number(t.hours_logged), 0)
    const completionPct = total > 0 ? Math.round((done / total) * 100) : 0
    return { total, done, blocked, estHrs, loggedHrs, completionPct }
  }

  const isOverdue = (p: Project) => p.end_date && new Date(p.end_date) < new Date() && p.status !== "DELIVERED"

  // Drag handlers
  const onDragStart = (e: React.DragEvent, projectId: string) => {
    if (!canEdit) { e.preventDefault(); return }
    setDragging(projectId)
    e.dataTransfer.effectAllowed = "move"
  }

  const onDrop = async (e: React.DragEvent, stageId: string) => {
    e.preventDefault()
    if (!dragging || !canEdit) return
    setDragOver(null)

    // Update locally first (optimistic)
    setProjects(prev => prev.map(p => p.id === dragging ? { ...p, status: stageId } : p))

    await fetch(`/api/projects/${dragging}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: stageId }),
    })
    setDragging(null)
  }

  return (
    <div className="overflow-x-auto pb-4">
      <div className="flex gap-3 min-w-max">
        {PIPELINE_STAGES.map(stage => {
          const stageProjects = projects.filter(p => getProjectStage(p) === stage.id)
          const totalValue = stageProjects.reduce((s, p) => s + Number(p.quoted_price), 0)
          const isOver = dragOver === stage.id

          return (
            <div
              key={stage.id}
              className={cn(
                "w-[260px] flex flex-col gap-3 rounded-xl border border-border/40 p-3 transition-colors",
                isOver ? "bg-primary/5 border-primary/40" : "bg-muted/10"
              )}
              onDragOver={e => { e.preventDefault(); setDragOver(stage.id) }}
              onDragLeave={() => setDragOver(null)}
              onDrop={e => onDrop(e, stage.id)}
            >
              {/* Column header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: stage.color }} />
                  <span className="text-xs font-semibold">{stage.label}</span>
                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0">{stageProjects.length}</Badge>
                </div>
                {totalValue > 0 && (
                  <span className="text-[10px] text-muted-foreground font-mono">{formatINR(totalValue)}</span>
                )}
              </div>

              {/* Cards */}
              <div className="space-y-2">
                {stageProjects.map(p => {
                  const { completionPct, loggedHrs, estHrs, blocked, done, total } = getProjectMetrics(p.id)
                  const overdue = isOverdue(p)
                  const hColor = healthColor(loggedHrs, estHrs, blocked > 0)

                  return (
                    <div
                      key={p.id}
                      draggable={canEdit}
                      onDragStart={e => onDragStart(e, p.id)}
                      className={cn(
                        "bg-card border border-border/50 rounded-lg p-3 cursor-grab active:cursor-grabbing transition-all hover:border-primary/40 hover:shadow-md group",
                        dragging === p.id && "opacity-40 scale-95"
                      )}
                    >
                      {/* Title row */}
                      <div className="flex items-start justify-between gap-1 mb-2">
                        <Link href={`/dashboard/projects/${p.id}/edit`}
                          className="text-xs font-semibold leading-tight hover:text-primary transition-colors line-clamp-2"
                          onClick={e => e.stopPropagation()}>
                          {p.name}
                        </Link>
                        <div className="shrink-0 h-2 w-2 rounded-full mt-0.5"
                          style={{ backgroundColor: hColor.includes("142") ? "#22c55e" : hColor.includes("38") ? "#f59e0b" : hColor.includes("0_84") ? "#ef4444" : "#6b7280" }} />
                      </div>

                      {/* Service type */}
                      <p className="text-[10px] text-muted-foreground mb-2">
                        {p.client_id ? clientMap[p.client_id] + " · " : ""}
                        {String(p.service_type).replace(/_/g, " ")}
                      </p>

                      {/* Progress bar */}
                      {total > 0 && (
                        <div className="mb-2">
                          <div className="flex justify-between text-[10px] text-muted-foreground mb-1">
                            <span>{done}/{total} tasks</span>
                            <span>{completionPct}%</span>
                          </div>
                          <div className="h-1 bg-muted rounded-full overflow-hidden">
                            <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${completionPct}%` }} />
                          </div>
                        </div>
                      )}

                      {/* Metrics row */}
                      <div className="flex items-center gap-2 flex-wrap">
                        {overdue && (
                          <Badge variant="destructive" className="text-[9px] px-1 py-0 gap-0.5">
                            <AlertTriangle className="h-2 w-2" /> Overdue
                          </Badge>
                        )}
                        {blocked > 0 && (
                          <Badge variant="warning" className="text-[9px] px-1 py-0">{blocked} blocked</Badge>
                        )}
                        {Number(p.quoted_price) > 0 && (
                          <span className="text-[10px] text-muted-foreground font-mono ml-auto">{formatINR(Number(p.quoted_price))}</span>
                        )}
                      </div>

                      {/* Hours */}
                      {estHrs > 0 && (
                        <div className="mt-2 flex items-center gap-1 text-[10px] text-muted-foreground">
                          <Clock className="h-2.5 w-2.5" />
                          <span className="font-mono">{loggedHrs.toFixed(1)}/{estHrs.toFixed(1)}h</span>
                        </div>
                      )}

                      {/* Quick actions */}
                      <div className="mt-2 pt-2 border-t border-border/30 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Link href={`/dashboard/projects/${p.id}/tasks`} onClick={e => e.stopPropagation()}
                          className="text-[10px] text-primary hover:underline">Tasks</Link>
                        <span className="text-border">·</span>
                        <Link href={`/dashboard/timelog?projectId=${p.id}`} onClick={e => e.stopPropagation()}
                          className="text-[10px] text-primary hover:underline">Log Time</Link>
                      </div>
                    </div>
                  )
                })}

                {stageProjects.length === 0 && (
                  <div className="border-2 border-dashed border-border/30 rounded-lg p-4 text-center text-[11px] text-muted-foreground">
                    Drop here
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
