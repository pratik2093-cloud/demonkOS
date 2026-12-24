"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { toast } from "sonner"
import {
  X,
  CheckSquare,
  Square,
  Clock,
  Play,
  Pause,
  Plus,
  Trash2,
  ExternalLink,
  MessageSquare,
  FileText,
  Layers,
  Send,
  Loader2,
  FolderOpen,
  Edit2,
  Check,
  Sparkles,
  Zap,
  FolderKanban,
  Paperclip,
  CheckCircle2,
} from "lucide-react"
import { cn } from "@/lib/utils"

export interface TaskDetailData {
  id: string
  name: string
  description?: string | null
  projectName: string
  projectId: string
  stageName: string
  stageId?: string | null
  estimatedHours: number
  actualHours?: number
  loggedHours?: number
  status: string
  priority?: string
  assignedTo?: string | null
  isPreTask?: boolean
  subtasks?: Array<{
    id: string
    task_id?: string
    name: string
    status?: string
    isDone?: boolean
    estimated_hours?: number
    microtasks?: Array<{ id: string; name: string; is_done?: boolean; isDone?: boolean }>
  }>
}

interface Props {
  taskId: string | null
  initialTaskData?: TaskDetailData | null
  currentUserId: string
  userName: string
  role: string
  isOpen: boolean
  onClose: () => void
  onTaskUpdated?: (updatedTask: any) => void
  onTaskDeleted?: (taskId: string) => void
}

export function TaskDetailDrawer({
  taskId,
  initialTaskData,
  currentUserId,
  userName,
  role,
  isOpen,
  onClose,
  onTaskUpdated,
  onTaskDeleted,
}: Props) {
  const [task, setTask] = useState<TaskDetailData | null>(initialTaskData || null)
  const [subtasks, setSubtasks] = useState<any[]>([])
  const [comments, setComments] = useState<any[]>([])
  const [assets, setAssets] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  // Edit fields
  const [isEditingTitle, setIsEditingTitle] = useState(false)
  const [titleInput, setTitleInput] = useState("")
  const [descInput, setDescInput] = useState("")
  const [statusInput, setStatusInput] = useState("TODO")
  const [priorityInput, setPriorityInput] = useState("NORMAL")
  const [estHoursInput, setEstHoursInput] = useState("4")
  const [assignedToInput, setAssignedToInput] = useState("")

  // Subtask & Checklist State
  const [newSubtaskName, setNewSubtaskName] = useState("")
  const [addingSubtask, setAddingSubtask] = useState(false)
  const [activeSubtaskIdForMicro, setActiveSubtaskIdForMicro] = useState<string | null>(null)
  const [newMicrotaskName, setNewMicrotaskName] = useState("")

  // Asset Attachment State
  const [showAddAsset, setShowAddAsset] = useState(false)
  const [assetName, setAssetName] = useState("")
  const [assetUrl, setAssetUrl] = useState("")
  const [assetType, setAssetType] = useState<"FIGMA" | "DRIVE" | "NOTION" | "GITHUB" | "LINK">("FIGMA")
  const [isAttachingAsset, setIsAttachingAsset] = useState(false)

  // Comment State
  const [newComment, setNewComment] = useState("")
  const [isPostingComment, setIsPostingComment] = useState(false)

  // Active Timer state
  const [isTiming, setIsTiming] = useState(false)
  const [timerSecs, setTimerSecs] = useState(0)
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)

  useEffect(() => {
    let interval: NodeJS.Timeout
    if (isTiming) {
      interval = setInterval(() => setTimerSecs(p => p + 1), 1000)
    }
    return () => clearInterval(interval)
  }, [isTiming])

  // Fetch full details whenever taskId changes and drawer is open
  useEffect(() => {
    if (!taskId || !isOpen) return

    let cancelled = false
    queueMicrotask(() => { if (!cancelled) setLoading(true) })
    fetch(`/api/tasks/${taskId}`)
      .then(res => res.json())
      .then(data => {
        if (cancelled) return
        if (data && data.task) {
          const t = data.task
          const fullTask: TaskDetailData = {
            id: t.id,
            name: t.name,
            description: t.description,
            projectName: t.projects?.name || initialTaskData?.projectName || "Studio Project",
            projectId: t.project_id || initialTaskData?.projectId || "",
            stageName: t.project_stages?.stage_name || initialTaskData?.stageName || "General Execution",
            stageId: t.stage_id,
            estimatedHours: Number(t.estimated_hours || 4),
            loggedHours: Number(t.actual_hours || 0),
            status: t.status || "TODO",
            priority: t.priority || "NORMAL",
            assignedTo: t.assigned_to || userName,
            isPreTask:
              t.project_stages?.stage_name?.toLowerCase().includes("pre-project") ||
              t.name.startsWith("0."),
          }

          setTask(fullTask)
          setTitleInput(fullTask.name)
          setDescInput(fullTask.description || "")
          setStatusInput(fullTask.status)
          setPriorityInput(fullTask.priority || "NORMAL")
          setEstHoursInput(String(fullTask.estimatedHours))
          setAssignedToInput(fullTask.assignedTo || "")

          // Format subtasks with nested microtasks
          const subs = (data.subtasks || []).map((s: any) => ({
            ...s,
            isDone: s.status === "DONE",
            microtasks: (data.microtasks || []).filter((m: any) => m.subtask_id === s.id),
          }))
          setSubtasks(subs)
          setComments(data.comments || [])
          setAssets(data.assets || [])
        } else if (initialTaskData) {
          setTask(initialTaskData)
          setTitleInput(initialTaskData.name)
          setDescInput(initialTaskData.description || "")
          setStatusInput(initialTaskData.status)
          setPriorityInput(initialTaskData.priority || "NORMAL")
          setEstHoursInput(String(initialTaskData.estimatedHours))
          setAssignedToInput(initialTaskData.assignedTo || "")
          setSubtasks(initialTaskData.subtasks || [])
        }
      })
      .catch(err => {
        if (cancelled) return
        console.warn("Task fetch error, fallback to initial data:", err)
        if (initialTaskData) {
          setTask(initialTaskData)
          setTitleInput(initialTaskData.name)
          setDescInput(initialTaskData.description || "")
          setStatusInput(initialTaskData.status)
          setPriorityInput(initialTaskData.priority || "NORMAL")
          setEstHoursInput(String(initialTaskData.estimatedHours))
          setAssignedToInput(initialTaskData.assignedTo || "")
          setSubtasks(initialTaskData.subtasks || [])
        }
      })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [taskId, isOpen, initialTaskData, userName])

  if (!isOpen || !task) return null

  // ── Save Task Edits (Title, Description, Status, Priority, Hours) ──
  const handleSaveTaskEdits = async (overrideUpdates?: Partial<TaskDetailData>) => {
    setIsSaving(true)
    const updates = {
      name: titleInput.trim() || task.name,
      description: descInput,
      status: statusInput,
      priority: priorityInput,
      estimatedHours: Number(estHoursInput) || task.estimatedHours,
      assignedTo: assignedToInput.trim() || task.assignedTo,
      ...overrideUpdates,
    }

    try {
      const res = await fetch(`/api/tasks/${task.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      })
      if (res.ok) {
        const updated = { ...task, ...updates }
        setTask(updated)
        onTaskUpdated?.(updated)
        setIsEditingTitle(false)
      }
    } catch (err) {
      console.error("Save task edits error:", err)
    } finally {
      setIsSaving(false)
    }
  }

  // ── Subtask Toggle & Creation ──
  const handleAddSubtask = async () => {
    if (!newSubtaskName.trim()) return
    const subObj = {
      id: crypto.randomUUID(),
      task_id: task.id,
      name: newSubtaskName.trim(),
      status: "TODO",
      isDone: false,
      estimated_hours: 1,
      microtasks: [],
    }

    try {
      const res = await fetch("/api/subtasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          taskId: task.id,
          projectId: task.projectId,
          name: newSubtaskName.trim(),
          estimatedHours: 1,
        }),
      })
      const data = await res.json()
      const realId = data?.id || subObj.id
      setSubtasks(prev => [...prev, { ...subObj, id: realId }])
      setNewSubtaskName("")
      setAddingSubtask(false)
    } catch (_) {
      setSubtasks(prev => [...prev, subObj])
      setNewSubtaskName("")
      setAddingSubtask(false)
    }
  }

  const handleToggleSubtask = async (subId: string, currentDone: boolean) => {
    const nextDone = !currentDone
    setSubtasks(prev =>
      prev.map(s => (s.id === subId ? { ...s, isDone: nextDone, status: nextDone ? "DONE" : "TODO" } : s))
    )

    await fetch(`/api/subtasks/${subId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextDone ? "DONE" : "TODO" }),
    }).catch(() => {})
  }

  const handleDeleteSubtask = async (subId: string) => {
    setSubtasks(prev => prev.filter(s => s.id !== subId))
    await fetch(`/api/subtasks/${subId}`, { method: "DELETE" }).catch(() => {})
  }

  // ── Microtask Checklist Item Add & Toggle ──
  const handleAddMicrotask = async (subId: string) => {
    if (!newMicrotaskName.trim()) return
    const microObj = {
      id: crypto.randomUUID(),
      subtask_id: subId,
      name: newMicrotaskName.trim(),
      is_done: false,
      isDone: false,
    }

    try {
      const res = await fetch("/api/microtasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subtaskId: subId,
          name: newMicrotaskName.trim(),
        }),
      })
      const data = await res.json()
      const realId = data?.id || microObj.id

      setSubtasks(prev =>
        prev.map(s =>
          s.id === subId
            ? { ...s, microtasks: [...(s.microtasks || []), { ...microObj, id: realId }] }
            : s
        )
      )
      setNewMicrotaskName("")
      setActiveSubtaskIdForMicro(null)
    } catch (_) {
      setSubtasks(prev =>
        prev.map(s =>
          s.id === subId
            ? { ...s, microtasks: [...(s.microtasks || []), microObj] }
            : s
        )
      )
      setNewMicrotaskName("")
      setActiveSubtaskIdForMicro(null)
    }
  }

  const handleToggleMicrotask = async (subId: string, microId: string, currentDone: boolean) => {
    const nextDone = !currentDone
    setSubtasks(prev =>
      prev.map(s => {
        if (s.id !== subId) return s
        const updated = (s.microtasks || []).map((m: any) =>
          m.id === microId ? { ...m, is_done: nextDone, isDone: nextDone } : m
        )
        return { ...s, microtasks: updated }
      })
    )

    await fetch(`/api/microtasks/${microId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_done: nextDone }),
    }).catch(() => {})
  }

  // ── Attach Link/File Asset (Saved to Project Files & Assets in Supabase) ──
  const handleAttachAsset = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!assetUrl.trim()) return
    setIsAttachingAsset(true)

    const payload = {
      projectId: task.projectId,
      name: assetName.trim() || `${task.name} — ${assetType} Deliverable`,
      url: assetUrl.trim(),
      assetType,
      category: "DELIVERABLE",
    }

    try {
      const res = await fetch(`/api/tasks/${task.id}/assets`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      const created = await res.json()
      setAssets(prev => [created, ...prev])
      setShowAddAsset(false)
      setAssetName("")
      setAssetUrl("")
    } catch (err) {
      console.error("Failed to attach asset:", err)
    } finally {
      setIsAttachingAsset(false)
    }
  }

  // ── Post Comment to Supabase audit_logs ──
  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newComment.trim()) return
    setIsPostingComment(true)

    try {
      const res = await fetch(`/api/tasks/${task.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          comment: newComment.trim(),
          authorName: userName,
          projectId: task.projectId,
        }),
      })
      const created = await res.json()
      setComments(prev => [created, ...prev])
      setNewComment("")
    } catch (err) {
      console.error("Failed to post comment:", err)
    } finally {
      setIsPostingComment(false)
    }
  }

  // ── Delete Task ──
  const handleDeleteTask = () => {
    setConfirmDeleteOpen(true)
  }

  const confirmDeleteTask = async () => {
    try {
      const res = await fetch(`/api/tasks/${task.id}`, { method: "DELETE" })
      if (!res.ok) {
        toast.error("Failed to delete task")
        return
      }
      toast.success("Task deleted")
      onTaskDeleted?.(task.id)
      onClose()
    } catch (err) {
      console.error("Delete task error:", err)
      toast.error("Failed to delete task")
    }
  }

  const formatTimer = (totalSec: number) => {
    const hrs = Math.floor(totalSec / 3600)
    const mins = Math.floor((totalSec % 3600) / 60)
    const secs = totalSec % 60
    return `${hrs.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
  }

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex justify-end animate-in fade-in duration-200">
      {/* Slide-over Drawer Container */}
      <div
        className="w-full max-w-2xl bg-slate-900 border-l border-slate-800 h-full overflow-y-auto flex flex-col shadow-2xl animate-in slide-in-from-right duration-300"
        onClick={e => e.stopPropagation()}
      >
        {/* ── TOP DRAWER HEADER ── */}
        <div className="p-6 border-b border-slate-800/80 bg-slate-950/80 sticky top-0 z-20 backdrop-blur space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge className="bg-primary/20 text-primary border-primary/30 text-xs font-mono font-bold">
                {task.projectName}
              </Badge>
              <Badge variant="outline" className="text-xs border-slate-700 text-slate-300">
                {task.stageName}
              </Badge>
              {task.isPreTask && (
                <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/40 text-[10px] font-bold">
                  ⚡ PRE-PROJECT SCOPE
                </Badge>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <Button
                size="sm"
                variant="ghost"
                onClick={onClose}
                className="h-8 w-8 p-0 rounded-full hover:bg-slate-800 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Editable Task Title */}
          <div className="flex items-center gap-2">
            {isEditingTitle ? (
              <div className="flex items-center gap-2 flex-1">
                <Input
                  autoFocus
                  value={titleInput}
                  onChange={e => setTitleInput(e.target.value)}
                  className="h-9 font-extrabold text-base bg-slate-900 border-primary"
                  onKeyDown={e => {
                    if (e.key === "Enter") handleSaveTaskEdits()
                    if (e.key === "Escape") setIsEditingTitle(false)
                  }}
                />
                <Button size="sm" onClick={() => handleSaveTaskEdits()} className="h-9 px-3 bg-primary text-primary-foreground font-semibold">
                  <Check className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2 flex-1 group">
                <h2
                  onClick={() => setIsEditingTitle(true)}
                  className="text-lg sm:text-xl font-extrabold text-foreground tracking-tight cursor-pointer hover:text-primary transition-colors flex-1"
                >
                  {task.name}
                </h2>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setIsEditingTitle(true)}
                  className="h-7 w-7 p-0 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-primary"
                >
                  <Edit2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}
          </div>

          {/* Quick Attributes Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            {/* Status Selector */}
            <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
              <span className="text-[10px] font-mono uppercase text-muted-foreground block">Status</span>
              <select
                value={statusInput}
                onChange={e => {
                  setStatusInput(e.target.value)
                  handleSaveTaskEdits({ status: e.target.value as any })
                }}
                className={cn(
                  "w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-xs font-bold cursor-pointer",
                  statusInput === "DONE" ? "text-emerald-400 border-emerald-500/40" : "text-foreground"
                )}
              >
                <option value="TODO">To Do</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="IN_REVIEW">In Review</option>
                <option value="DONE">Done</option>
                <option value="BLOCKED">Blocked</option>
              </select>
            </div>

            {/* Priority Selector */}
            <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
              <span className="text-[10px] font-mono uppercase text-muted-foreground block">Priority</span>
              <select
                value={priorityInput}
                onChange={e => {
                  setPriorityInput(e.target.value)
                  handleSaveTaskEdits({ priority: e.target.value })
                }}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-xs font-bold cursor-pointer text-foreground"
              >
                <option value="URGENT">P1 - Urgent</option>
                <option value="HIGH">P2 - High</option>
                <option value="NORMAL">P3 - Normal</option>
              </select>
            </div>

            {/* Hours Est / Logged */}
            <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
              <span className="text-[10px] font-mono uppercase text-muted-foreground block">Hours (Est / Log)</span>
              <span className="font-mono font-bold text-primary block text-xs">
                {task.estimatedHours}h est · {task.loggedHours || 0}h log
              </span>
            </div>

            {/* Assignee */}
            <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
              <span className="text-[10px] font-mono uppercase text-muted-foreground block">Assigned Member</span>
              <span className="font-semibold text-foreground truncate block text-xs">
                {task.assignedTo || userName}
              </span>
            </div>
          </div>
        </div>

        {/* ── MAIN DRAWER BODY ── */}
        <div className="p-6 space-y-6 flex-1 text-xs">
          {/* 1. Description & Delivery Brief */}
          <div className="space-y-2 p-4 rounded-2xl bg-slate-950/80 border border-slate-800">
            <div className="flex items-center justify-between">
              <Label className="font-bold text-xs text-foreground flex items-center gap-1.5">
                <FileText className="h-4 w-4 text-primary" /> Scope &amp; Deliverable Brief
              </Label>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => handleSaveTaskEdits()}
                disabled={isSaving}
                className="h-6 text-[11px] text-primary hover:bg-slate-900"
              >
                {isSaving ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <CheckCircle2 className="h-3 w-3 mr-1" />}
                Save Brief
              </Button>
            </div>
            <textarea
              rows={3}
              value={descInput}
              onChange={e => setDescInput(e.target.value)}
              placeholder="Add scope details, design specifications, CAD requirements, or Figma links for this task…"
              className="w-full bg-slate-900 border border-slate-800 rounded-xl p-3 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary resize-none leading-relaxed"
            />
          </div>

          {/* 2. Subtasks & Microtask Checklist */}
          <div className="space-y-3 p-4 rounded-2xl bg-slate-950/80 border border-slate-800">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-xs text-foreground flex items-center gap-1.5">
                  <CheckSquare className="h-4 w-4 text-emerald-400" /> Subtasks &amp; Microtask Checklist
                </h3>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  {subtasks.filter(s => s.isDone).length} of {subtasks.length} subtasks completed
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setAddingSubtask(true)}
                className="h-7 text-xs border-slate-700 bg-slate-900 hover:bg-slate-800 text-primary font-semibold"
              >
                <Plus className="h-3.5 w-3.5 mr-1" /> Add Subtask
              </Button>
            </div>

            {/* Inline Subtask Input */}
            {addingSubtask && (
              <div className="flex gap-2 p-2 bg-slate-900 rounded-xl border border-slate-800 animate-fade-in">
                <Input
                  autoFocus
                  value={newSubtaskName}
                  onChange={e => setNewSubtaskName(e.target.value)}
                  placeholder="Subtask name (e.g., Desktop 1440px Breakpoint specs)…"
                  className="h-8 text-xs bg-slate-950 border-slate-800"
                  onKeyDown={e => {
                    if (e.key === "Enter") handleAddSubtask()
                    if (e.key === "Escape") setAddingSubtask(false)
                  }}
                />
                <Button size="sm" className="h-8 text-xs bg-primary text-primary-foreground font-semibold" onClick={handleAddSubtask}>
                  Add
                </Button>
                <Button size="sm" variant="ghost" className="h-8 text-xs" onClick={() => setAddingSubtask(false)}>
                  ✕
                </Button>
              </div>
            )}

            {/* Subtasks List */}
            <div className="space-y-2 divide-y divide-slate-800/40">
              {subtasks.length === 0 && !addingSubtask && (
                <p className="text-muted-foreground text-center py-4 text-[11px]">
                  No subtasks added yet. Click &quot;Add Subtask&quot; to break this deliverable down.
                </p>
              )}

              {subtasks.map(sub => (
                <div key={sub.id} className="pt-2 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 group">
                    <div className="flex items-center gap-2 flex-1">
                      <button
                        type="button"
                        onClick={() => handleToggleSubtask(sub.id, sub.isDone)}
                        className="text-muted-foreground hover:text-foreground"
                      >
                        {sub.isDone ? (
                          <CheckSquare className="h-4 w-4 text-emerald-400" />
                        ) : (
                          <Square className="h-4 w-4 text-muted-foreground" />
                        )}
                      </button>
                      <span className={cn("font-medium text-xs flex-1", sub.isDone ? "line-through text-muted-foreground" : "text-foreground")}>
                        {sub.name}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setActiveSubtaskIdForMicro(activeSubtaskIdForMicro === sub.id ? null : sub.id)
                          setNewMicrotaskName("")
                        }}
                        className="h-6 text-[10px] text-primary hover:bg-slate-900 px-2"
                      >
                        + Checklist Item
                      </Button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSubtask(sub.id)}
                        className="text-muted-foreground hover:text-destructive p-1"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>

                  {/* Microtask Checklists */}
                  <div className="ml-6 pl-2.5 border-l border-slate-800 space-y-1">
                    {activeSubtaskIdForMicro === sub.id && (
                      <div className="flex gap-1.5 py-1">
                        <Input
                          autoFocus
                          value={newMicrotaskName}
                          onChange={e => setNewMicrotaskName(e.target.value)}
                          placeholder="Microtask checklist item…"
                          className="h-6 text-[11px] bg-slate-900 border-slate-800"
                          onKeyDown={e => {
                            if (e.key === "Enter") handleAddMicrotask(sub.id)
                            if (e.key === "Escape") setActiveSubtaskIdForMicro(null)
                          }}
                        />
                        <Button size="sm" className="h-6 text-[10px] bg-primary text-primary-foreground font-semibold" onClick={() => handleAddMicrotask(sub.id)}>
                          Add
                        </Button>
                      </div>
                    )}

                    {(sub.microtasks || []).map((m: any) => {
                      const isMicroDone = m.is_done ?? m.isDone
                      return (
                        <div key={m.id} className="flex items-center gap-2 py-0.5 text-[11px]">
                          <button
                            type="button"
                            onClick={() => handleToggleMicrotask(sub.id, m.id, isMicroDone)}
                            className="text-muted-foreground hover:text-foreground"
                          >
                            {isMicroDone ? (
                              <CheckSquare className="h-3.5 w-3.5 text-emerald-400" />
                            ) : (
                              <Square className="h-3.5 w-3.5 text-muted-foreground" />
                            )}
                          </button>
                          <span className={cn(isMicroDone ? "line-through text-muted-foreground" : "text-slate-300")}>
                            {m.name}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 3. Links & Deliverables (Stored in Project's Files & Assets) */}
          <div className="space-y-3 p-4 rounded-2xl bg-slate-950/80 border border-slate-800">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-xs text-foreground flex items-center gap-1.5">
                  <Paperclip className="h-4 w-4 text-blue-400" /> Deliverables &amp; Asset Links
                </h3>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  ⚡ Auto-synced to Project&apos;s &quot;Files &amp; Assets&quot; workspace in Supabase.
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowAddAsset(true)}
                className="h-7 text-xs border-slate-700 bg-slate-900 hover:bg-slate-800 text-blue-400 font-semibold"
              >
                <Plus className="h-3.5 w-3.5 mr-1" /> Attach Link / File
              </Button>
            </div>

            {/* Add Asset Form */}
            {showAddAsset && (
              <form onSubmit={handleAttachAsset} className="p-3 bg-slate-900 rounded-xl border border-slate-800 space-y-2.5 animate-fade-in">
                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-1">
                    <Label className="text-[10px] text-muted-foreground mb-1 block">Type</Label>
                    <select
                      value={assetType}
                      onChange={e => setAssetType(e.target.value as any)}
                      className="w-full h-8 bg-slate-950 border border-slate-800 rounded-lg px-2 text-xs text-foreground"
                    >
                      <option value="FIGMA">Figma File</option>
                      <option value="DRIVE">Google Drive</option>
                      <option value="NOTION">Notion Spec</option>
                      <option value="GITHUB">GitHub PR</option>
                      <option value="LINK">Direct URL</option>
                    </select>
                  </div>
                  <div className="col-span-2">
                    <Label className="text-[10px] text-muted-foreground mb-1 block">Label / Title</Label>
                    <Input
                      placeholder="e.g. Master Design Tokens v1.2"
                      value={assetName}
                      onChange={e => setAssetName(e.target.value)}
                      className="h-8 text-xs bg-slate-950 border-slate-800"
                    />
                  </div>
                </div>

                <div>
                  <Label className="text-[10px] text-muted-foreground mb-1 block">URL Link</Label>
                  <Input
                    required
                    placeholder="https://figma.com/file/... or https://drive.google.com/..."
                    value={assetUrl}
                    onChange={e => setAssetUrl(e.target.value)}
                    className="h-8 text-xs bg-slate-950 border-slate-800"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <Button type="button" size="sm" variant="ghost" className="h-7 text-xs" onClick={() => setShowAddAsset(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" size="sm" disabled={isAttachingAsset} className="h-7 text-xs bg-primary text-primary-foreground font-semibold">
                    {isAttachingAsset ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <Check className="h-3 w-3 mr-1" />}
                    Save to Project Assets
                  </Button>
                </div>
              </form>
            )}

            {/* Asset Items */}
            <div className="space-y-1.5">
              {assets.length === 0 && !showAddAsset && (
                <p className="text-muted-foreground text-center py-3 text-[11px]">
                  No deliverable files linked. Attach a Figma or Drive link above.
                </p>
              )}
              {assets.map(a => (
                <div key={a.id} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900 border border-slate-800/80 hover:bg-slate-850">
                  <div className="flex items-center gap-2 truncate flex-1">
                    <Badge variant="outline" className="text-[9px] font-mono border-slate-700 uppercase">
                      {a.asset_type || "LINK"}
                    </Badge>
                    <span className="font-semibold text-xs text-foreground truncate">{a.name}</span>
                  </div>
                  <a
                    href={a.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline text-xs font-semibold flex items-center gap-1 shrink-0 ml-2"
                  >
                    Open <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              ))}
            </div>
          </div>

          {/* 4. Comments & Activity Stream */}
          <div className="space-y-3 p-4 rounded-2xl bg-slate-950/80 border border-slate-800">
            <h3 className="font-bold text-xs text-foreground flex items-center gap-1.5">
              <MessageSquare className="h-4 w-4 text-amber-400" /> Team Discussion &amp; Activity Log
            </h3>

            {/* Comment Form */}
            <form onSubmit={handlePostComment} className="flex gap-2">
              <Input
                placeholder="Write a progress update, question, or note…"
                value={newComment}
                onChange={e => setNewComment(e.target.value)}
                className="h-8 text-xs bg-slate-900 border-slate-800 flex-1"
              />
              <Button type="submit" size="sm" disabled={isPostingComment} className="h-8 text-xs bg-primary text-primary-foreground font-semibold px-3">
                {isPostingComment ? <Loader2 className="h-3 w-3 animate-spin" /> : <Send className="h-3 w-3" />}
              </Button>
            </form>

            {/* Comments List */}
            <div className="space-y-2 pt-2 divide-y divide-slate-800/40">
              {comments.length === 0 && (
                <p className="text-muted-foreground text-center py-3 text-[11px]">
                  No comments yet. Post an update for the team.
                </p>
              )}
              {comments.map(c => (
                <div key={c.id} className="pt-2 space-y-1">
                  <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                    <span className="font-semibold text-slate-300">{c.authorName}</span>
                    <span className="font-mono">{c.createdAt ? new Date(c.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "Just now"}</span>
                  </div>
                  <p className="text-xs text-foreground leading-relaxed bg-slate-900/60 p-2 rounded-lg border border-slate-800/60">
                    {c.comment}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── BOTTOM DRAWER FOOTER & ACTIONS ── */}
        <div className="p-4 border-t border-slate-800 bg-slate-950 sticky bottom-0 z-20 flex items-center justify-between gap-3">
          <Button
            size="sm"
            variant="destructive"
            onClick={handleDeleteTask}
            className="text-xs font-semibold h-8 flex items-center gap-1.5"
          >
            <Trash2 className="h-3.5 w-3.5" /> Delete
          </Button>

          <div className="flex items-center gap-2">
            <Link href={`/dashboard/projects/${task.projectId}`}>
              <Button variant="outline" size="sm" className="text-xs font-semibold h-8 border-slate-700 bg-slate-900 hover:bg-slate-800">
                <FolderKanban className="h-3.5 w-3.5 mr-1.5 text-primary" /> Open Project
              </Button>
            </Link>
            <Button
              size="sm"
              onClick={() => {
                const nextStatus = statusInput === "DONE" ? "TODO" : "DONE"
                setStatusInput(nextStatus)
                handleSaveTaskEdits({ status: nextStatus })
              }}
              className={cn(
                "text-xs font-semibold h-8",
                statusInput === "DONE" ? "bg-slate-800 text-foreground" : "bg-emerald-600 hover:bg-emerald-700 text-white shadow-md"
              )}
            >
              <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" />
              {statusInput === "DONE" ? "Mark Incomplete" : "Mark as Complete"}
            </Button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDeleteOpen}
        onOpenChange={setConfirmDeleteOpen}
        title="Delete task?"
        description={`Are you sure you want to delete "${task.name}"? Subtasks and comments inside it may also be removed.`}
        onConfirm={confirmDeleteTask}
      />
    </div>
  )
}
