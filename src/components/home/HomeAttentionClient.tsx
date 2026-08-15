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
  status: "TODO" | "IN_PROGRESS" | "DONE"
}

interface Props {
  userName: string
  role: string
  currentUserId: string
  activeProjects: any[]
  totalPipelineValue: number
  unpaidInvoicesCount: number
  unpaidInvoicesTotal: number
}

export function HomeAttentionClient({
  userName,
  role,
  currentUserId,
  activeProjects,
  totalPipelineValue,
  unpaidInvoicesCount,
  unpaidInvoicesTotal,
}: Props) {
  const router = useRouter()

  // Live Timer State
  const [activeTimer, setActiveTimer] = useState<ActiveTaskTimer>({
    taskId: "t-01",
    taskName: "Figma Design Tokens QC",
    projectName: "Moksha Web Platform",
    projectId: "proj-001",
    isRunning: true,
    seconds: 6140, // 1h 42m 20s
  })

  // Timer Tick
  useEffect(() => {
    let interval: NodeJS.Timeout
    if (activeTimer.isRunning) {
      interval = setInterval(() => {
        setActiveTimer(prev => ({ ...prev, seconds: prev.seconds + 1 }))
      }, 1000)
    }
    return () => clearInterval(interval)
  }, [activeTimer.isRunning])

  const formatTimer = (totalSec: number) => {
    const hrs = Math.floor(totalSec / 3600)
    const mins = Math.floor((totalSec % 3600) / 60)
    const secs = totalSec % 60
    return `${hrs.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
  }

  // Priority Attention Items
  const attentionItems: NeedsAttentionItem[] = [
    {
      id: "att-1",
      type: "CLIENT_REVIEW",
      title: "Client Review Pending Sign-Off",
      subtitle: "Moksha Web Platform · Milestone 2 Prototype Demo",
      urgency: "HIGH",
      actionLabel: "Review & Sign",
      actionHref: "/dashboard/projects/proj-001",
    },
    {
      id: "att-2",
      type: "OVERDUE_INVOICE",
      title: `Invoice Overdue: ₹2,40,000`,
      subtitle: "Moksha Health Tech · Milestone 1 Deposit (12 days overdue)",
      urgency: "HIGH",
      actionLabel: "Record UTR",
      actionHref: "/dashboard/invoices",
    },
    {
      id: "att-3",
      type: "OVERDUE_TASK",
      title: "Draft Angle CAD Analysis Overdue",
      subtitle: "Apex Hardware CMF · Vikram Sen",
      urgency: "MEDIUM",
      actionLabel: "Inspect CAD",
      actionHref: "/dashboard/projects/proj-002",
    },
    {
      id: "att-4",
      type: "OVER_CAPACITY",
      title: "Designer Over-Allocated (44h / 40h)",
      subtitle: "Ananya Iyer · Week 1 schedule exceeding studio capacity",
      urgency: "MEDIUM",
      actionLabel: "Rebalance",
      actionHref: "/dashboard/team",
    },
  ]

  // Today's Workload Tasks
  const [todayTasks, setTodayTasks] = useState<TodayTask[]>([
    {
      id: "t-101",
      name: "High-Fidelity Dashboard Responsive Screens",
      projectName: "Moksha Web Platform",
      projectId: "proj-001",
      stageName: "UI/UX Prototyping",
      estimatedHours: 8,
      loggedHours: 5.5,
      status: "IN_PROGRESS",
    },
    {
      id: "t-102",
      name: "Anodized Aluminium Enclosure Tooling CAD",
      projectName: "Apex Hardware CMF",
      projectId: "proj-002",
      stageName: "SolidWorks Modeling",
      estimatedHours: 6,
      loggedHours: 2.0,
      status: "TODO",
    },
    {
      id: "t-103",
      name: "Brand Monogram Vector Golden Ratio Polish",
      projectName: "Komorebi Brand Identity",
      projectId: "proj-003",
      stageName: "Visual Identity",
      estimatedHours: 4,
      loggedHours: 4.0,
      status: "DONE",
    },
  ])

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
    setActiveTimer(prev => ({ ...prev, isRunning: !prev.isRunning }))
  }

  const handleStopActiveTimer = () => {
    setActiveTimer(prev => ({ ...prev, isRunning: false, seconds: 0 }))
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* ── 1. CURRENTLY WORKING LIVE TIMER BANNER ── */}
      {activeTimer.seconds > 0 && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/15 via-slate-900 to-slate-900 border border-amber-500/30 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/20 border border-primary/40 flex items-center justify-center text-primary shrink-0">
              <Clock className={cn("h-5 w-5", activeTimer.isRunning && "animate-spin-slow")} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-amber-400 animate-ping"></span> Currently Working
                </span>
                <span className="text-xs text-muted-foreground">• {activeTimer.projectName}</span>
              </div>
              <h3 className="text-sm font-bold text-foreground">{activeTimer.taskName}</h3>
            </div>
          </div>

          <div className="flex items-center gap-3 self-end sm:self-auto">
            <span className="text-xl font-mono font-black text-primary tracking-wider">
              {formatTimer(activeTimer.seconds)}
            </span>
            <div className="flex items-center gap-1.5">
              <Button
                size="sm"
                variant="outline"
                onClick={handleToggleActiveTimer}
                className="h-8 px-2.5 text-xs font-semibold"
              >
                {activeTimer.isRunning ? (
                  <>
                    <Pause className="h-3.5 w-3.5 mr-1 text-amber-400" /> Pause
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5 mr-1 text-emerald-400" /> Resume
                  </>
                )}
              </Button>
              <Button
                size="sm"
                variant="destructive"
                onClick={handleStopActiveTimer}
                className="h-8 px-2.5 text-xs font-semibold"
              >
                <Square className="h-3.5 w-3.5 mr-1 fill-white" /> Stop
              </Button>
              <Link href={`/dashboard/projects/${activeTimer.projectId}`}>
                <Button size="sm" variant="ghost" className="h-8 text-xs text-muted-foreground hover:text-foreground">
                  Go to Project →
                </Button>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* ── 2. NEEDS ATTENTION (OPERATIONAL RADAR) ── */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-destructive" /> Needs Immediate Attention ({attentionItems.length})
          </h2>
          <span className="text-xs text-muted-foreground font-mono">Urgent Action Required</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {attentionItems.map(item => (
            <div
              key={item.id}
              className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-slate-700 transition-all flex items-center justify-between gap-3 shadow-md group"
            >
              <div className="space-y-1 truncate">
                <div className="flex items-center gap-2">
                  <Badge
                    variant={item.urgency === "HIGH" ? "destructive" : "secondary"}
                    className="text-[9px] px-1.5 py-0 h-4 font-bold"
                  >
                    {item.urgency}
                  </Badge>
                  <span className="text-xs font-bold text-foreground truncate">{item.title}</span>
                </div>
                <p className="text-[11px] text-muted-foreground truncate">{item.subtitle}</p>
              </div>

              <Link href={item.actionHref}>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs font-semibold shrink-0 group-hover:border-primary group-hover:text-primary transition-colors"
                >
                  {item.actionLabel}
                  <ChevronRight className="h-3 w-3 ml-1" />
                </Button>
              </Link>
            </div>
          ))}
        </div>
      </div>

      {/* ── 3. TODAY'S WORKLOAD & ACTIVE SPRINT ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Assigned Tasks & 1-Click Timer */}
        <div className="lg:col-span-2 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" /> Today&apos;s Workload ({todayTasks.length})
            </h2>
            <Link href="/dashboard/work" className="text-xs text-primary hover:underline flex items-center gap-1 font-semibold">
              Open Work Workspace <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          <Card className="border-slate-800 bg-slate-900/80 shadow-lg">
            <CardContent className="p-0">
              <div className="divide-y divide-slate-800/60">
                {todayTasks.map(task => {
                  const isCurrentRunning = activeTimer.taskId === task.id && activeTimer.isRunning
                  const isDone = task.status === "DONE"

                  return (
                    <div
                      key={task.id}
                      className={cn(
                        "p-3.5 flex items-center justify-between gap-3 text-xs transition-colors",
                        isCurrentRunning ? "bg-amber-500/5" : "hover:bg-slate-800/30"
                      )}
                    >
                      <div className="space-y-1 truncate">
                        <div className="flex items-center gap-2">
                          <span
                            className={cn(
                              "font-bold truncate",
                              isDone ? "line-through text-muted-foreground" : "text-foreground"
                            )}
                          >
                            {task.name}
                          </span>
                          <Badge variant="outline" className="text-[10px] font-mono shrink-0">
                            {task.stageName}
                          </Badge>
                        </div>
                        <p className="text-[11px] text-muted-foreground truncate">
                          {task.projectName} • {task.loggedHours}h / {task.estimatedHours}h logged
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {isDone ? (
                          <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 text-[10px]">
                            Completed
                          </Badge>
                        ) : isCurrentRunning ? (
                          <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30 font-mono text-[10px] animate-pulse">
                            Timing Active
                          </Badge>
                        ) : (
                          <Button
                            size="sm"
                            onClick={() => handleStartTaskTimer(task)}
                            className="h-7 text-xs font-semibold bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm flex items-center gap-1"
                          >
                            <Play className="h-3 w-3 fill-current" /> Start
                          </Button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right 1 Col: Role-Specific Summary Panel */}
        <div className="space-y-3">
          <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-primary" /> Studio Overview
          </h2>

          <div className="space-y-3">
            {/* Quick Metrics */}
            <Card className="border-slate-800 bg-slate-900/80 shadow-md">
              <CardContent className="p-4 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Active Projects</span>
                  <span className="font-mono font-bold text-foreground">{activeProjects?.length ?? 4}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Pipeline Value</span>
                  <span className="font-mono font-bold text-primary">{formatINR(totalPipelineValue || 1420000)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Unpaid Invoices</span>
                  <span className="font-mono font-bold text-destructive">
                    {unpaidInvoicesCount || 2} ({formatINR(unpaidInvoicesTotal || 480000)})
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* Quick Links */}
            <Card className="border-slate-800 bg-slate-900/60 shadow-md">
              <CardContent className="p-3 space-y-1 text-xs">
                <Link
                  href="/dashboard/projects/new"
                  className="w-full px-3 py-2 rounded-xl flex items-center justify-between text-muted-foreground hover:bg-slate-800 hover:text-foreground transition-colors"
                >
                  <span className="font-medium">Create New Project</span>
                  <ArrowRight className="h-3.5 w-3.5 text-primary" />
                </Link>
                <Link
                  href="/dashboard/deals"
                  className="w-full px-3 py-2 rounded-xl flex items-center justify-between text-muted-foreground hover:bg-slate-800 hover:text-foreground transition-colors"
                >
                  <span className="font-medium">BD &amp; Deal Flow CMS</span>
                  <ArrowRight className="h-3.5 w-3.5 text-primary" />
                </Link>
                <Link
                  href="/dashboard/templates"
                  className="w-full px-3 py-2 rounded-xl flex items-center justify-between text-muted-foreground hover:bg-slate-800 hover:text-foreground transition-colors"
                >
                  <span className="font-medium">Studio Knowledge Vault</span>
                  <ArrowRight className="h-3.5 w-3.5 text-primary" />
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
