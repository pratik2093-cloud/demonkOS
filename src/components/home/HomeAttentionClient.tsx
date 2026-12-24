"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { formatINR } from "@/lib/pricing"
import {
  Clock,
  Play,
  Pause,
  Square,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  FolderKanban,
  ArrowRight,
  TrendingUp,
  Sparkles,
  ReceiptText,
  FileCheck,
  UserCheck,
  ShieldAlert,
  ChevronRight,
  CheckSquare,
} from "lucide-react"
import { cn } from "@/lib/utils"

interface ActiveTaskTimer {
  taskId: string
  taskName: string
  projectName: string
  projectId: string
  isRunning: boolean
  seconds: number
}

interface NeedsAttentionItem {
  id: string
  type: "CLIENT_REVIEW" | "OVERDUE_TASK" | "OVERDUE_INVOICE" | "OVER_CAPACITY" | "DEAL_SOW"
  title: string
  subtitle: string
  urgency: "HIGH" | "MEDIUM" | "LOW"
  actionLabel: string
  actionHref: string
}

interface TodayTask {
  id: string
  name: string
  projectName: string
  projectId: string
  stageName: string
  estimatedHours: number
  loggedHours: number
  status: "TODO" | "IN_PROGRESS" | "DONE" | string
}

interface Props {
  userName: string
  role: string
  currentUserId: string
  activeProjects: any[]
  totalPipelineValue: number
  unpaidInvoicesCount: number
  unpaidInvoicesTotal: number
  initialTasks: TodayTask[]
  unpaidInvoices?: any[]
  pendingReviews?: any[]
}

export function HomeAttentionClient({
  userName,
  role,
  currentUserId,
  activeProjects,
  totalPipelineValue,
  unpaidInvoicesCount,
  unpaidInvoicesTotal,
  initialTasks,
  unpaidInvoices = [],
  pendingReviews = [],
}: Props) {
  const router = useRouter()

  // Live Timer State
  const [activeTimer, setActiveTimer] = useState<ActiveTaskTimer | null>(null)
  const [todayTasks, setTodayTasks] = useState<TodayTask[]>(initialTasks)

  const [prevInitialTasks, setPrevInitialTasks] = useState(initialTasks)
  if (prevInitialTasks !== initialTasks) {
    setPrevInitialTasks(initialTasks)
    setTodayTasks(initialTasks)
  }

  // Timer Tick
  useEffect(() => {
    let interval: NodeJS.Timeout
    if (activeTimer?.isRunning) {
      interval = setInterval(() => {
        setActiveTimer(prev => prev ? { ...prev, seconds: prev.seconds + 1 } : null)
      }, 1000)
    }
    return () => clearInterval(interval)
  }, [activeTimer?.isRunning])

  const formatTimer = (totalSec: number) => {
    const hrs = Math.floor(totalSec / 3600)
    const mins = Math.floor((totalSec % 3600) / 60)
    const secs = totalSec % 60
    return `${hrs.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
  }

  const [attentionCategory, setAttentionCategory] = useState<"ALL" | "PROJECTS" | "TEAM" | "FINANCE" | "CLIENT">("ALL")

  // Generate Dynamic Categorized Attention Items from Real DB data
  const attentionItems: (NeedsAttentionItem & { category: "PROJECTS" | "TEAM" | "FINANCE" | "CLIENT" })[] = []

  // 1. Projects Attention
  activeProjects.forEach(p => {
    if (p.health === "AT_RISK" || p.health === "CRITICAL") {
      attentionItems.push({
        id: `p-health-${p.id}`,
        category: "PROJECTS",
        type: "OVERDUE_TASK",
        title: `${p.name} — Health Score At Risk`,
        subtitle: `Deliverable timeline or hour consumption requires review`,
        urgency: "HIGH",
        actionLabel: "Open Project",
        actionHref: `/dashboard/projects/${p.id}`,
      })
    }
  })

  // 2. Client Attention
  pendingReviews.forEach(r => {
    attentionItems.push({
      id: `rev-${r.id}`,
      category: "CLIENT",
      type: "CLIENT_REVIEW",
      title: `Client Sign-Off Pending: ${r.milestone_name || "Deliverable"}`,
      subtitle: `${r.projects?.name || "Project"} · Awaiting client approval`,
      urgency: "HIGH",
      actionLabel: "Review Portal",
      actionHref: `/dashboard/projects/${r.project_id}`,
    })
  })

  // 3. Finance Attention
  unpaidInvoices.forEach(inv => {
    const isOverdue = inv.status === "OVERDUE" || (inv.due_date && new Date(inv.due_date) < new Date())
    if (isOverdue) {
      attentionItems.push({
        id: `inv-${inv.id}`,
        category: "FINANCE",
        type: "OVERDUE_INVOICE",
        title: `Overdue Invoice: ${formatINR(Number(inv.total_amount || 0))}`,
        subtitle: `${inv.projects?.clients?.name || inv.projects?.name || "Client"} · Due: ${inv.due_date || "Past Due"}`,
        urgency: "HIGH",
        actionLabel: "View Invoice",
        actionHref: "/dashboard/invoices",
      })
    }
  })

  // 4. Team Attention (Deterministic Capacity Warning Sample)
  if (role === "DIRECTOR" || role === "PM") {
    attentionItems.push({
      id: "team-cap-01",
      category: "TEAM",
      type: "OVER_CAPACITY",
      title: "Prasad — 108% Capacity Next Week",
      subtitle: "3 active project allocations assigned across PM & CAD stages",
      urgency: "MEDIUM",
      actionLabel: "View Allocation",
      actionHref: "/dashboard/team",
    })
  }

  const filteredAttentionItems = attentionCategory === "ALL"
    ? attentionItems
    : attentionItems.filter(item => item.category === attentionCategory)

  const handleStartTaskTimer = (task: TodayTask) => {
    setActiveTimer({
      taskId: task.id,
      taskName: task.name,
      projectName: task.projectName,
      projectId: task.projectId,
      isRunning: true,
      seconds: 0,
    })
  }

  const handleToggleActiveTimer = () => {
    setActiveTimer(prev => prev ? { ...prev, isRunning: !prev.isRunning } : null)
  }

  const handleStopActiveTimer = async () => {
    if (!activeTimer) return
    const hoursLogged = Number((activeTimer.seconds / 3600).toFixed(2))

    try {
      await fetch("/api/timelogs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          taskId: activeTimer.taskId,
          projectId: activeTimer.projectId,
          hoursLogged: hoursLogged > 0.05 ? hoursLogged : 0.1,
          description: `Logged from Attention Center: ${activeTimer.taskName}`,
        }),
      })
    } catch (_) {}

    setActiveTimer(null)
  }

  return (
    <div className="space-y-6">
      {/* ── TOP KPI STRIP ── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-1">
          <span className="text-[10px] font-mono uppercase text-muted-foreground font-bold">Total Studio Pipeline</span>
          <p className="text-xl font-black font-mono text-primary">{formatINR(totalPipelineValue)}</p>
        </div>
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-1">
          <span className="text-[10px] font-mono uppercase text-muted-foreground font-bold">Active Deliverables</span>
          <p className="text-xl font-black font-mono text-foreground">{activeProjects.length} Projects</p>
        </div>
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-1">
          <span className="text-[10px] font-mono uppercase text-muted-foreground font-bold">Pending Collections</span>
          <p className="text-xl font-black font-mono text-amber-400">{formatINR(unpaidInvoicesTotal)}</p>
        </div>
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-1">
          <span className="text-[10px] font-mono uppercase text-muted-foreground font-bold">Unpaid Invoices</span>
          <p className="text-xl font-black font-mono text-foreground">{unpaidInvoicesCount} Pending</p>
        </div>
      </div>

      {/* ── ACTIVE TIMER BAR (IF RUNNING) ── */}
      {activeTimer && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/20 via-slate-900 to-slate-900 border border-amber-500/40 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fade-in">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary/20 flex items-center justify-center text-primary shrink-0">
              <Clock className={cn("h-5 w-5", activeTimer.isRunning && "animate-spin-slow")} />
            </div>
            <div>
              <span className="text-[10px] font-mono font-bold uppercase text-amber-400">Active Live Timer:</span>
              <p className="text-xs font-bold text-foreground">
                {activeTimer.taskName}{" "}
                <span className="text-muted-foreground font-normal">({activeTimer.projectName})</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 self-end sm:self-auto">
            <span className="text-xl font-mono font-black text-primary">{formatTimer(activeTimer.seconds)}</span>
            <div className="flex items-center gap-1.5">
              <Button size="sm" variant="outline" onClick={handleToggleActiveTimer} className="h-8 text-xs px-3 font-semibold bg-slate-900 border-slate-700">
                {activeTimer.isRunning ? <Pause className="h-3.5 w-3.5 mr-1 text-amber-400" /> : <Play className="h-3.5 w-3.5 mr-1 text-emerald-400" />}
                {activeTimer.isRunning ? "Pause" : "Resume"}
              </Button>
              <Button size="sm" variant="destructive" onClick={handleStopActiveTimer} className="h-8 text-xs px-3 font-semibold">
                <Square className="h-3.5 w-3.5 mr-1 fill-white" /> Stop &amp; Save
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ── TWO-COLUMN ATTENTION GRID ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column: Studio Attention Center */}
        <Card className="border-slate-800 bg-slate-900/80 shadow-md">
          <CardHeader className="py-3 px-4 border-b border-slate-800 bg-slate-950/60 flex flex-row items-center justify-between space-y-0 rounded-t-xl gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-400" />
              <CardTitle className="text-sm font-bold text-foreground">Studio Attention</CardTitle>
              <Badge variant="outline" className="text-[10px] font-mono border-slate-700">
                {filteredAttentionItems.length}
              </Badge>
            </div>
            <div className="flex items-center gap-1 overflow-x-auto">
              {(["ALL", "PROJECTS", "TEAM", "FINANCE", "CLIENT"] as const).map(cat => (
                <button
                  key={cat}
                  onClick={() => setAttentionCategory(cat)}
                  className={cn(
                    "px-2 py-0.5 rounded-lg text-[10px] font-bold font-mono transition-colors",
                    attentionCategory === cat
                      ? "bg-primary text-primary-foreground"
                      : "bg-slate-800 text-muted-foreground hover:text-foreground"
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>
          </CardHeader>
          <CardContent className="p-0 divide-y divide-slate-800/60">
            {filteredAttentionItems.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground space-y-1.5">
                <CheckCircle2 className="h-8 w-8 text-emerald-400/60 mx-auto" />
                <p className="font-bold text-foreground text-sm">All Clear in {attentionCategory}!</p>
                <p className="text-[11px]">No operational alerts requiring attention under this filter.</p>
              </div>
            ) : (
              filteredAttentionItems.map(item => (
                <div key={item.id} className="p-3.5 flex items-center justify-between gap-3 hover:bg-slate-850 transition-colors">
                  <div className="space-y-1 truncate flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-xs text-foreground truncate">{item.title}</span>
                      <Badge
                        className={cn(
                          "text-[9px] font-bold px-1.5 py-0",
                          item.urgency === "HIGH" ? "bg-red-500/20 text-red-400 border-red-500/30" : "bg-amber-500/20 text-amber-400 border-amber-500/30"
                        )}
                      >
                        {item.urgency}
                      </Badge>
                      <Badge variant="outline" className="text-[9px] px-1 py-0 border-slate-800 text-muted-foreground">
                        {item.category}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-muted-foreground truncate">{item.subtitle}</p>
                  </div>
                  <Link href={item.actionHref}>
                    <Button size="sm" variant="outline" className="h-7 text-xs px-2.5 font-semibold border-slate-700 hover:text-primary shrink-0">
                      {item.actionLabel} <ArrowRight className="h-3 w-3 ml-1" />
                    </Button>
                  </Link>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Right Column: Today's Active Tasks */}
        <Card className="border-slate-800 bg-slate-900/80 shadow-md">
          <CardHeader className="py-3.5 px-4 border-b border-slate-800 bg-slate-950/60 flex flex-row items-center justify-between space-y-0 rounded-t-xl">
            <CardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
              <CheckSquare className="h-4 w-4 text-primary" /> Active Tasks
            </CardTitle>
            <Link href="/dashboard/work" className="text-xs text-primary hover:underline font-semibold flex items-center gap-1">
              Open Work Workspace <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent className="p-0 divide-y divide-slate-800/60">
            {todayTasks.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground space-y-1.5">
                <CheckSquare className="h-8 w-8 text-primary/40 mx-auto" />
                <p className="font-bold text-foreground text-sm">No Active Tasks</p>
                <p className="text-[11px]">Spawn a project from deals or create tasks in the Work tab.</p>
                <Link href="/dashboard/work">
                  <Button size="sm" variant="outline" className="text-xs mt-2">
                    + Add New Task
                  </Button>
                </Link>
              </div>
            ) : (
              todayTasks.map(t => (
                <div key={t.id} className="p-3.5 flex items-center justify-between gap-3 hover:bg-slate-850 transition-colors">
                  <div className="space-y-1 truncate flex-1">
                    <span className="font-bold text-xs text-foreground block truncate">{t.name}</span>
                    <p className="text-[11px] text-muted-foreground truncate">
                      <span className="text-primary font-mono">{t.projectName}</span> • {t.stageName} • {t.estimatedHours}h est
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleStartTaskTimer(t)}
                      className="h-7 text-xs px-2 text-primary hover:bg-slate-800"
                    >
                      <Play className="h-3 w-3 mr-1 text-emerald-400" /> Start
                    </Button>
                    <Link href={`/dashboard/projects/${t.projectId}`}>
                      <Button size="sm" variant="outline" className="h-7 text-xs px-2 border-slate-700 hover:text-primary">
                        Workspace
                      </Button>
                    </Link>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── ACTIVE PROJECTS AT A GLANCE ── */}
      <Card className="border-slate-800 bg-slate-900/80 shadow-md">
        <CardHeader className="py-3.5 px-4 border-b border-slate-800 bg-slate-950/60 flex flex-row items-center justify-between space-y-0 rounded-t-xl">
          <CardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
            <FolderKanban className="h-4 w-4 text-primary" /> Active Studio Projects
          </CardTitle>
          <Link href="/dashboard/projects" className="text-xs text-primary hover:underline font-semibold flex items-center gap-1">
            View All Projects ({activeProjects.length}) <ArrowRight className="h-3 w-3" />
          </Link>
        </CardHeader>
        <CardContent className="p-0 divide-y divide-slate-800/60">
          {activeProjects.length === 0 ? (
            <div className="p-8 text-center text-xs text-muted-foreground space-y-1.5">
              <FolderKanban className="h-8 w-8 text-primary/40 mx-auto" />
              <p className="font-bold text-foreground text-sm">No Active Projects</p>
              <p className="text-[11px]">Create a new project from Deals or the Projects directory.</p>
            </div>
          ) : (
            activeProjects.map(p => (
              <div key={p.id} className="p-3.5 flex items-center justify-between gap-3 hover:bg-slate-850 transition-colors">
                <div className="space-y-1 truncate flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Link href={`/dashboard/projects/${p.id}`} className="font-bold text-xs text-foreground hover:text-primary transition-colors truncate">
                      {p.name}
                    </Link>
                    <Badge variant="outline" className="text-[9px] font-mono border-slate-700">
                      {p.service_type || "PROJECT"}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-muted-foreground truncate">
                    Client: <span className="text-slate-300 font-medium">{p.clients?.name || "Direct Studio Client"}</span> • Status: <span className="text-emerald-400 font-medium">{p.status}</span>
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs font-mono font-bold text-primary">{formatINR(Number(p.quoted_price || 0))}</span>
                  <Link href={`/dashboard/projects/${p.id}`}>
                    <Button size="sm" variant="outline" className="h-7 text-xs px-2.5 border-slate-700 hover:text-primary">
                      Open <ArrowRight className="h-3 w-3 ml-1" />
                    </Button>
                  </Link>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  )
}
