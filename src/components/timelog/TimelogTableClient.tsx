"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Trash2, Loader2, Filter, Clock, Search, FolderKanban, Users } from "lucide-react"
import { cn } from "@/lib/utils"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { toast } from "sonner"

interface Log {
  id: string
  date: string
  hours_logged: number
  is_billable: boolean
  notes: string | null
  user_id: string
  project_id: string
  users?: { name: string } | null
  tasks?: { name: string } | null
  subtasks?: { name: string } | null
  projects?: { name: string } | null
}

interface Member {
  id: string
  name: string
}

interface Project {
  id: string
  name: string
}

interface Props {
  logs: Log[]
  members: Member[]
  projects: Project[]
  currentUserId: string
  isDirectorOrPM: boolean
}

export function TimelogTableClient({
  logs: initialLogs,
  members,
  projects,
  currentUserId,
  isDirectorOrPM,
}: Props) {
  const [logs, setLogs] = useState<Log[]>(initialLogs)
  const [filterProject, setFilterProject] = useState("")
  const [filterEmployee, setFilterEmployee] = useState("")
  const [filterBillable, setFilterBillable] = useState<string>("ALL")
  const [searchTerm, setSearchTerm] = useState("")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const [deleting, setDeleting] = useState<string | null>(null)
  const [pendingDelete, setPendingDelete] = useState<{ id: string; ownerId: string } | null>(null)

  const [prevInitialLogs, setPrevInitialLogs] = useState(initialLogs)
  if (prevInitialLogs !== initialLogs) {
    setPrevInitialLogs(initialLogs)
    setLogs(initialLogs)
  }

  // Refresh when a new log is added via the form
  useEffect(() => {
    const handler = async () => {
      const res = await fetch("/api/timelogs")
      if (res.ok) {
        const data = await res.json()
        setLogs(data)
      }
    }
    window.addEventListener("timelog-added", handler)
    return () => window.removeEventListener("timelog-added", handler)
  }, [])

  const filteredLogs = logs.filter(l => {
    if (filterProject && l.project_id !== filterProject) return false
    if (filterEmployee && l.user_id !== filterEmployee) return false
    if (filterBillable === "BILLABLE" && !l.is_billable) return false
    if (filterBillable === "NON_BILLABLE" && l.is_billable) return false
    if (dateFrom && l.date < dateFrom) return false
    if (dateTo && l.date > dateTo) return false
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase()
      const matchNote = l.notes?.toLowerCase().includes(q)
      const matchTask = l.tasks?.name?.toLowerCase().includes(q)
      const matchProject = l.projects?.name?.toLowerCase().includes(q)
      const matchUser = l.users?.name?.toLowerCase().includes(q)
      if (!matchNote && !matchTask && !matchProject && !matchUser) return false
    }
    return true
  })

  const totalFiltered = filteredLogs.reduce((s, l) => s + Number(l.hours_logged || 0), 0)
  const billableFiltered = filteredLogs
    .filter(l => l.is_billable)
    .reduce((s, l) => s + Number(l.hours_logged || 0), 0)
  const billableRatio = totalFiltered > 0 ? (billableFiltered / totalFiltered) * 100 : 0

  const deleteLog = (id: string, ownerId: string) => {
    if (!isDirectorOrPM && ownerId !== currentUserId) return
    setPendingDelete({ id, ownerId })
  }

  const confirmDeleteLog = async () => {
    if (!pendingDelete) return
    const { id } = pendingDelete
    setDeleting(id)
    try {
      const res = await fetch(`/api/timelogs/${id}`, { method: "DELETE" })
      if (!res.ok) {
        toast.error("Failed to delete time entry")
        return
      }
      setLogs(prev => prev.filter(l => l.id !== id))
      toast.success("Time entry deleted")
    } finally {
      setDeleting(null)
    }
  }

  return (
    <Card className="glass border-border/40">
      <CardHeader className="pb-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <Clock className="h-4 w-4 text-primary" /> Studio Time Log History
            </CardTitle>
            <CardDescription className="text-xs">
              Filtered history across all team members and studio projects
            </CardDescription>
          </div>

          <div className="flex items-center gap-3 bg-muted/40 px-3 py-1.5 rounded-lg border border-border/40 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="text-muted-foreground">Total:</span>
              <span className="font-mono font-bold text-foreground">{totalFiltered.toFixed(1)}h</span>
            </div>
            <span className="text-muted-foreground">·</span>
            <div className="flex items-center gap-1.5">
              <span className="text-muted-foreground">Billable:</span>
              <span className="font-mono font-bold text-emerald-400">
                {billableFiltered.toFixed(1)}h ({billableRatio.toFixed(0)}%)
              </span>
            </div>
          </div>
        </div>

        {/* Filters Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-3">
          {/* Project Filter */}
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

          {/* User / Member Filter */}
          <select
            value={filterEmployee}
            onChange={e => setFilterEmployee(e.target.value)}
            className="h-8 rounded-md border border-input bg-background px-2.5 py-1 text-xs shadow-sm"
          >
            <option value="">All Team Members ({members.length})</option>
            {members.map(m => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>

          {/* Billable Filter */}
          <select
            value={filterBillable}
            onChange={e => setFilterBillable(e.target.value)}
            className="h-8 rounded-md border border-input bg-background px-2.5 py-1 text-xs shadow-sm"
          >
            <option value="ALL">All Hours (Billable &amp; Internal)</option>
            <option value="BILLABLE">Billable Only</option>
            <option value="NON_BILLABLE">Non-Billable / Overhead Only</option>
          </select>

          {/* Search Box */}
          <div className="relative">
            <Search className="h-3.5 w-3.5 absolute left-2.5 top-2.5 text-muted-foreground" />
            <Input
              placeholder="Search task, project, note..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="h-8 pl-8 text-xs bg-background"
            />
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {filteredLogs.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground">
            <Clock className="h-8 w-8 mx-auto mb-2 opacity-50" />
            No time entries match your selected filter criteria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/50 bg-muted/20">
                  <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Date</th>
                  <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Project</th>
                  <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Task &amp; Notes</th>
                  <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Member</th>
                  <th className="text-right px-4 py-2.5 font-medium text-muted-foreground">Hours</th>
                  <th className="text-center px-4 py-2.5 font-medium text-muted-foreground">Type</th>
                  <th className="text-right px-4 py-2.5 font-medium text-muted-foreground"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/30">
                {filteredLogs.map(l => {
                  const canDelete = isDirectorOrPM || l.user_id === currentUserId

                  return (
                    <tr key={l.id} className="hover:bg-muted/10 transition-colors">
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground whitespace-nowrap">
                        {l.date}
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold text-foreground whitespace-nowrap">
                        {l.projects?.name || "Project"}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <div className="font-medium text-foreground">
                          {l.tasks?.name || "Task"}
                        </div>
                        {l.notes && (
                          <span className="text-[11px] text-muted-foreground block truncate max-w-xs">
                            {l.notes}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs whitespace-nowrap">
                        <span className="font-medium text-foreground">
                          {l.users?.name || "User"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-xs text-primary whitespace-nowrap">
                        {Number(l.hours_logged).toFixed(1)}h
                      </td>
                      <td className="px-4 py-3 text-center whitespace-nowrap">
                        <Badge
                          variant={l.is_billable ? "success" : "secondary"}
                          className="text-[10px]"
                        >
                          {l.is_billable ? "Billable" : "Overhead"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {canDelete && (
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => deleteLog(l.id, l.user_id)}
                            disabled={deleting === l.id}
                            className="h-7 w-7 text-muted-foreground hover:text-destructive"
                          >
                            {deleting === l.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="h-3.5 w-3.5" />
                            )}
                          </Button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>

      <ConfirmDialog
        open={!!pendingDelete}
        onOpenChange={(open) => !open && setPendingDelete(null)}
        title="Delete time entry?"
        description="This will permanently remove the logged hours from this project."
        onConfirm={confirmDeleteLog}
      />
    </Card>
  )
}
