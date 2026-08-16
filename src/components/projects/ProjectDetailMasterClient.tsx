"use client"

import { useState } from "react"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ContextualAddMenu } from "@/components/common/ContextualAddMenu"
import { TaskTreeClient, Task, SubTask, MicroTask } from "@/components/tasks/TaskTreeClient"
import { GanttClient, Stage } from "@/components/gantt/GanttClient"
import { InvoicingClient } from "@/components/invoices/InvoicingClient"
import { ExpenseTrackerClient, Expense } from "@/components/expenses/ExpenseTrackerClient"
import { AssetLibraryClient } from "@/components/assets/AssetLibraryClient"
import { ShareLinkClient } from "@/components/share/ShareLinkClient"
import { ContractManagerClient } from "@/components/contracts/ContractManagerClient"
import { ClientReviewPanel } from "@/components/share/ClientReviewPanel"
import { ProjectDiscussionHub } from "@/components/share/ProjectDiscussionHub"
import { ProjectActivityTimeline } from "@/components/projects/ProjectActivityTimeline"
import { ChangeRequestModal } from "@/components/projects/ChangeRequestModal"
import { ProjectRetrospectiveView } from "@/components/projects/ProjectRetrospectiveView"
import { ProjectBenchmarkCard } from "@/components/projects/ProjectBenchmarkCard"
import { generateClientCredentials } from "@/lib/client_portal_security"
import {
  calculateProjectHealth,
  calculateScopeVariance,
  calculateCommercialSnapshot,
} from "@/lib/project_intelligence"
import {
  getChangeRequests,
  getProjectRisks,
  getProjectDecisions,
  getProjectRetrospective,
  createProjectRisk,
  createProjectDecision,
  saveProjectRetrospective,
  ChangeRequest,
  ProjectRisk,
  ProjectDecision,
  ProjectRetrospective,
} from "@/lib/operations_store"
import { formatINR } from "@/lib/pricing"
import {
  FolderKanban,
  Layers,
  Calendar,
  Users,
  DollarSign,
  FolderOpen,
  ArrowLeft,
  Share2,
  CheckCircle2,
  AlertTriangle,
  Play,
  Clock,
  Sparkles,
  ChevronRight,
  TrendingUp,
  FileText,
  Shield,
  ChevronDown,
  Zap,
  Activity,
  GitPullRequest,
  ShieldAlert,
  Plus,
  XCircle,
  HelpCircle,
} from "lucide-react"
import { cn } from "@/lib/utils"

interface Props {
  project: any
  client: any
  stages: any[]
  tasks: any[]
  subtasks: any[]
  microtasks: any[]
  invoices: any[]
  expenses: any[]
  assets: any[]
  contracts: any[]
  reviews: any[]
  role: string
  currentUserId: string
  initialTab?: string
}

export function ProjectDetailMasterClient({
  project,
  client,
  stages: initialStages,
  tasks: initialTasks,
  subtasks: initialSubtasks,
  microtasks: initialMicrotasks,
  invoices: initialInvoices,
  expenses: initialExpenses,
  assets: initialAssets,
  contracts,
  reviews,
  role,
  currentUserId,
  initialTab = "overview",
}: Props) {
  const [activeTab, setActiveTab] = useState<string>(initialTab)
  const [overviewSubTab, setOverviewSubTab] = useState<"TIMELINE" | "CR" | "RISKS" | "DECISIONS" | "BENCHMARKS" | "RETRO">("TIMELINE")
  const [showPricingWaterfall, setShowPricingWaterfall] = useState(false)
  const [showHealthModal, setShowHealthModal] = useState(false)
  const [showCrModal, setShowCrModal] = useState(false)
  const [showAddRiskModal, setShowAddRiskModal] = useState(false)
  const [showAddDecisionModal, setShowAddDecisionModal] = useState(false)

  // ── Mutable Live State Synchronized Across All Tabs ──
  const [projectState, setProjectState] = useState(project)
  const [stagesState, setStagesState] = useState<Stage[]>(initialStages)
  const [tasksState, setTasksState] = useState<Task[]>(initialTasks)
  const [subtasksState, setSubtasksState] = useState<SubTask[]>(initialSubtasks)
  const [microtasksState, setMicrotasksState] = useState<MicroTask[]>(initialMicrotasks)
  const [invoicesState, setInvoicesState] = useState<any[]>(initialInvoices)
  const [expensesState, setExpensesState] = useState<Expense[]>(initialExpenses)
  const [assetsState, setAssetsState] = useState<any[]>(initialAssets)

  // ── Operations Stores State ──
  const [changeRequestsState, setChangeRequestsState] = useState<ChangeRequest[]>(getChangeRequests(project.id))
  const [risksState, setRisksState] = useState<ProjectRisk[]>(getProjectRisks(project.id))
  const [decisionsState, setDecisionsState] = useState<ProjectDecision[]>(getProjectDecisions(project.id))
  const [retrospectiveState, setRetrospectiveState] = useState<ProjectRetrospective | null>(getProjectRetrospective(project.id))

  // New Risk Form State
  const [newRiskTitle, setNewRiskTitle] = useState("")
  const [newRiskDesc, setNewRiskDesc] = useState("")
  const [newRiskSeverity, setNewRiskSeverity] = useState<"LOW" | "MEDIUM" | "HIGH" | "CRITICAL">("MEDIUM")
  const [newRiskMitigation, setNewRiskMitigation] = useState("")

  // New Decision Form State
  const [newDecTitle, setNewDecTitle] = useState("")
  const [newDecDesc, setNewDecDesc] = useState("")
  const [newDecImpact, setNewDecImpact] = useState("")

  // ── Deterministic Operations Intelligence Calculations ──
  const healthResult = calculateProjectHealth({
    project: projectState,
    stages: stagesState,
    tasks: tasksState,
    invoices: invoicesState,
    expenses: expensesState,
    reviews,
  })

  const scopeResult = calculateScopeVariance({
    project: projectState,
    stages: stagesState,
    tasks: tasksState,
    usedRevisions: 2,
  })

  const commercialResult = calculateCommercialSnapshot({
    project: projectState,
    tasks: tasksState,
    invoices: invoicesState,
    expenses: expensesState,
  })

  const quotedPrice = commercialResult.quotedPrice
  const totalTasksCount = tasksState.length
  const completedTasksCount = tasksState.filter(t => t.status === "DONE").length
  const progressPct = totalTasksCount > 0 ? Math.round((completedTasksCount / totalTasksCount) * 100) : 0
  const currentStage = stagesState[0]?.stage_name || "Discovery & Scoping"

  const handleCrCreated = (newCr: ChangeRequest) => {
    setChangeRequestsState(prev => [newCr, ...prev])
    // If approved or drafted, adjust project price and tasks
    if (newCr.additional_cost > 0) {
      setProjectState((prev: any) => ({
        ...prev,
        quoted_price: Number(prev.quoted_price || 0) + newCr.additional_cost,
      }))
    }
  }

  const handleCreateRisk = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newRiskTitle.trim()) return
    const created = createProjectRisk({
      project_id: projectState.id,
      title: newRiskTitle.trim(),
      description: newRiskDesc.trim() || "Operational delivery risk",
      probability: "MEDIUM",
      impact: "HIGH",
      severity: newRiskSeverity,
      owner: role === "DIRECTOR" ? "Director" : "PM",
      mitigation: newRiskMitigation.trim() || "Regular PM checkpoint",
      status: "OPEN",
      due_date: new Date(Date.now() + 14 * 86400000).toISOString().split("T")[0],
    })
    setRisksState(prev => [created, ...prev])
    setShowAddRiskModal(false)
    setNewRiskTitle("")
    setNewRiskDesc("")
    setNewRiskMitigation("")
  }

  const handleCreateDecision = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newDecTitle.trim()) return
    const created = createProjectDecision({
      project_id: projectState.id,
      title: newDecTitle.trim(),
      description: newDecDesc.trim() || "Architecture decision",
      decision_date: new Date().toISOString().split("T")[0],
      decision_owner: role === "DIRECTOR" ? "Pratik Jagtap (Director)" : "PM",
      participants: ["Director", "PM", "Design Lead"],
      impact: newDecImpact.trim() || "Project architecture & delivery baseline",
    })
    setDecisionsState(prev => [created, ...prev])
    setShowAddDecisionModal(false)
    setNewDecTitle("")
    setNewDecDesc("")
    setNewDecImpact("")
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* ── TOP BREADCRUMB & CONTEXTUAL ACTIONS ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Link
          href="/dashboard/projects"
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground font-semibold transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Back to All Projects
        </Link>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            onClick={() => setShowCrModal(true)}
            className="h-8 px-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-semibold text-xs flex items-center gap-1.5 shadow-md"
          >
            <GitPullRequest className="h-3.5 w-3.5" /> + Change Request
          </Button>
          <ContextualAddMenu context="PROJECT" projectId={projectState.id} />
          <Button
            size="sm"
            variant="outline"
            onClick={() => setActiveTab("client")}
            className="border-slate-700 bg-slate-900 text-xs font-semibold hover:bg-slate-800"
          >
            <Share2 className="h-3.5 w-3.5 mr-1.5 text-primary" /> Public Share Link
          </Button>
        </div>
      </div>

      {/* ── HERO BANNER: PROJECT HEADER ── */}
      <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 pointer-events-none opacity-5">
          <FolderKanban className="h-64 w-64 text-primary" />
        </div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
                {projectState.name}
              </h1>
              <Badge
                variant={healthResult.status === "HEALTHY" ? "success" : healthResult.status === "AT_RISK" ? "warning" : "destructive"}
                className="text-xs px-3 py-1 font-bold"
              >
                ● Health: {healthResult.score}/100 ({healthResult.status.replace("_", " ")})
              </Badge>
              <Badge variant="outline" className="text-xs border-slate-700 text-muted-foreground">
                {projectState.service_type || "DIGITAL_PRODUCT"}
              </Badge>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Client: <span className="font-semibold text-foreground">{client?.name || "Private Client"}</span> •{" "}
              {client?.industry || "Creative Tech"}
            </p>
          </div>

          <div className="flex items-center gap-6 bg-slate-950/80 p-4 rounded-2xl border border-slate-800 shadow-inner">
            <div className="space-y-0.5">
              <span className="text-[10px] font-mono uppercase text-muted-foreground block">Quoted Price</span>
              <span className="text-lg sm:text-xl font-mono font-extrabold text-primary">
                {formatINR(quotedPrice)}
              </span>
            </div>
            <div className="h-8 w-px bg-slate-800" />
            <div className="space-y-0.5">
              <span className="text-[10px] font-mono uppercase text-muted-foreground block">Progress</span>
              <span className="text-lg sm:text-xl font-mono font-extrabold text-emerald-400">
                {progressPct}%
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ── SCOPE CREEP DETECTION BANNER ── */}
      {scopeResult.isCreeping && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fade-in text-xs">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
              <AlertTriangle className="h-4 w-4" />
            </div>
            <div>
              <span className="font-bold text-amber-400 block text-xs">⚠ SCOPE EXPANSION DETECTED</span>
              <p className="text-foreground/80 text-[11px]">
                {scopeResult.warnings.join(" ")}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              size="sm"
              onClick={() => setShowCrModal(true)}
              className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs h-7 px-3"
            >
              + Create Change Request
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setOverviewSubTab("CR")}
              className="border-amber-500/30 text-amber-300 hover:bg-amber-500/10 text-xs h-7 px-2.5"
            >
              Review Scope
            </Button>
          </div>
        </div>
      )}

      {/* ── MASTER 6-TAB OPERATING CONTAINER ── */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="bg-slate-900 border border-slate-800 p-1 rounded-2xl flex flex-wrap h-auto gap-1">
          <TabsTrigger value="overview" className="rounded-xl px-4 py-2 text-xs font-semibold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <Layers className="h-3.5 w-3.5 mr-1.5" /> Overview &amp; Scoping
          </TabsTrigger>
          <TabsTrigger value="work" className="rounded-xl px-4 py-2 text-xs font-semibold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <FolderKanban className="h-3.5 w-3.5 mr-1.5" /> Work &amp; Tasks ({totalTasksCount})
          </TabsTrigger>
          <TabsTrigger value="timeline" className="rounded-xl px-4 py-2 text-xs font-semibold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <Calendar className="h-3.5 w-3.5 mr-1.5" /> Timeline &amp; Milestones ({stagesState.length})
          </TabsTrigger>
          <TabsTrigger value="client" className="rounded-xl px-4 py-2 text-xs font-semibold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <Users className="h-3.5 w-3.5 mr-1.5" /> Client Portal &amp; SOW
          </TabsTrigger>
          <TabsTrigger value="finance" className="rounded-xl px-4 py-2 text-xs font-semibold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <DollarSign className="h-3.5 w-3.5 mr-1.5" /> Finance &amp; Invoices ({invoicesState.length})
          </TabsTrigger>
          <TabsTrigger value="files" className="rounded-xl px-4 py-2 text-xs font-semibold data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <FolderOpen className="h-3.5 w-3.5 mr-1.5" /> Files &amp; Assets ({assetsState.length})
          </TabsTrigger>
        </TabsList>

        {/* ── TAB 1: OVERVIEW & SCOPING (OPERATIONS INTELLIGENCE) ── */}
        <TabsContent value="overview" className="space-y-6 animate-fade-in mt-0">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* 1. Project Health Score Card */}
            <Card className="border-slate-800 bg-slate-900/60 shadow-lg">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xs font-bold text-muted-foreground uppercase flex items-center gap-1.5">
                    <Activity className="h-3.5 w-3.5 text-primary" /> Project Health Score
                  </CardTitle>
                  <Badge
                    variant={healthResult.status === "HEALTHY" ? "success" : healthResult.status === "AT_RISK" ? "warning" : "destructive"}
                    className="text-[10px] font-bold px-2 py-0.5"
                  >
                    {healthResult.status.replace("_", " ")}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-black font-mono text-foreground">{healthResult.score}</span>
                  <span className="text-xs text-muted-foreground font-mono">/ 100</span>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-800 text-[11px]">
                  <div><span className="text-muted-foreground">Schedule: </span><span className="font-bold text-foreground">{healthResult.signals.scheduleScore}%</span></div>
                  <div><span className="text-muted-foreground">Hours Burn: </span><span className="font-bold text-foreground">{healthResult.signals.hoursConsumptionPct}%</span></div>
                  <div><span className="text-muted-foreground">Scope Exp: </span><span className={healthResult.signals.scopeVariancePct > 10 ? "text-amber-400 font-bold" : "text-foreground font-bold"}>+{healthResult.signals.scopeVariancePct}%</span></div>
                  <div><span className="text-muted-foreground">Tasks Done: </span><span className="font-bold text-foreground">{healthResult.signals.taskCompletionPct}%</span></div>
                </div>

                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setShowHealthModal(true)}
                  className="w-full h-7 text-[11px] font-semibold border-slate-700 hover:text-primary"
                >
                  {healthResult.deductions.length > 0 ? `View ${healthResult.deductions.length} Issues ➔` : "View Health Breakdown ➔"}
                </Button>
              </CardContent>
            </Card>

            {/* 2. Commercial Snapshot Card */}
            <Card className="border-slate-800 bg-slate-900/60 shadow-lg">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xs font-bold text-muted-foreground uppercase flex items-center gap-1.5">
                    <DollarSign className="h-3.5 w-3.5 text-primary" /> Commercial Snapshot
                  </CardTitle>
                  <Badge
                    variant={commercialResult.isMarginDeclining ? "destructive" : "success"}
                    className="text-[10px] font-bold px-2 py-0.5"
                  >
                    {commercialResult.actualMarginPct}% Margin ({commercialResult.marginVariancePct > 0 ? `+${commercialResult.marginVariancePct}%` : `${commercialResult.marginVariancePct}%`})
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div><span className="text-muted-foreground">Quoted: </span><span className="font-mono font-bold text-primary">{formatINR(commercialResult.quotedPrice)}</span></div>
                  <div><span className="text-muted-foreground">Collected: </span><span className="font-mono font-bold text-emerald-400">{formatINR(commercialResult.totalPaid)}</span></div>
                  <div><span className="text-muted-foreground">Outstanding: </span><span className="font-mono font-bold text-amber-400">{formatINR(commercialResult.outstanding)}</span></div>
                  <div><span className="text-muted-foreground">Actual Cost: </span><span className="font-mono font-bold text-foreground">{formatINR(commercialResult.totalActualCost)}</span></div>
                </div>

                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setActiveTab("finance")}
                  className="w-full h-7 text-[11px] font-semibold border-slate-700 hover:text-emerald-400 mt-1"
                >
                  Manage Invoices &amp; Costs ➔
                </Button>
              </CardContent>
            </Card>

            {/* 3. Rapid Studio Actions Card */}
            <Card className="border-slate-800 bg-slate-900/60 shadow-lg">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-bold text-muted-foreground uppercase flex items-center gap-1.5">
                  <Zap className="h-3.5 w-3.5 text-amber-400" /> Operational Short-Cuts
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                <Button
                  onClick={() => setShowCrModal(true)}
                  className="w-full justify-between bg-slate-950/80 border border-slate-800 hover:bg-slate-800 text-foreground font-semibold text-xs h-8"
                >
                  <span className="flex items-center gap-1.5">
                    <GitPullRequest className="h-3.5 w-3.5 text-purple-400" /> Draft Change Request
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                </Button>
                <Button
                  onClick={() => setShowAddRiskModal(true)}
                  className="w-full justify-between bg-slate-950/80 border border-slate-800 hover:bg-slate-800 text-foreground font-semibold text-xs h-8"
                >
                  <span className="flex items-center gap-1.5">
                    <ShieldAlert className="h-3.5 w-3.5 text-red-400" /> Log Project Risk
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                </Button>
                <Button
                  onClick={() => setShowAddDecisionModal(true)}
                  className="w-full justify-between bg-slate-950/80 border border-slate-800 hover:bg-slate-800 text-foreground font-semibold text-xs h-8"
                >
                  <span className="flex items-center gap-1.5">
                    <FileText className="h-3.5 w-3.5 text-amber-400" /> Record Decision
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* ── OVERVIEW SUB-SECTIONS NAVIGATION ── */}
          <div className="space-y-4 pt-2">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <div className="flex items-center gap-1.5 overflow-x-auto">
                <button
                  onClick={() => setOverviewSubTab("TIMELINE")}
                  className={cn(
                    "px-3 py-1.5 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5",
                    overviewSubTab === "TIMELINE" ? "bg-primary text-primary-foreground" : "bg-slate-900 text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Activity className="h-3.5 w-3.5" /> Activity Feed
                </button>
                <button
                  onClick={() => setOverviewSubTab("CR")}
                  className={cn(
                    "px-3 py-1.5 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5",
                    overviewSubTab === "CR" ? "bg-primary text-primary-foreground" : "bg-slate-900 text-muted-foreground hover:text-foreground"
                  )}
                >
                  <GitPullRequest className="h-3.5 w-3.5" /> Change Requests ({changeRequestsState.length})
                </button>
                <button
                  onClick={() => setOverviewSubTab("RISKS")}
                  className={cn(
                    "px-3 py-1.5 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5",
                    overviewSubTab === "RISKS" ? "bg-primary text-primary-foreground" : "bg-slate-900 text-muted-foreground hover:text-foreground"
                  )}
                >
                  <ShieldAlert className="h-3.5 w-3.5" /> Risk Register ({risksState.length})
                </button>
                <button
                  onClick={() => setOverviewSubTab("DECISIONS")}
                  className={cn(
                    "px-3 py-1.5 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5",
                    overviewSubTab === "DECISIONS" ? "bg-primary text-primary-foreground" : "bg-slate-900 text-muted-foreground hover:text-foreground"
                  )}
                >
                  <FileText className="h-3.5 w-3.5" /> Decision Log ({decisionsState.length})
                </button>
                <button
                  onClick={() => setOverviewSubTab("BENCHMARKS")}
                  className={cn(
                    "px-3 py-1.5 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5",
                    overviewSubTab === "BENCHMARKS" ? "bg-primary text-primary-foreground" : "bg-slate-900 text-muted-foreground hover:text-foreground"
                  )}
                >
                  <TrendingUp className="h-3.5 w-3.5" /> Benchmarks
                </button>
                <button
                  onClick={() => setOverviewSubTab("RETRO")}
                  className={cn(
                    "px-3 py-1.5 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5",
                    overviewSubTab === "RETRO" ? "bg-primary text-primary-foreground" : "bg-slate-900 text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Sparkles className="h-3.5 w-3.5 text-amber-400" /> Retrospective
                </button>
              </div>
            </div>

            {/* SUBTAB 1: ACTIVITY TIMELINE */}
            {overviewSubTab === "TIMELINE" && (
              <ProjectActivityTimeline
                projectId={projectState.id}
                tasks={tasksState}
                invoices={invoicesState}
                reviews={reviews}
                changeRequests={changeRequestsState}
                risks={risksState}
                decisions={decisionsState}
              />
            )}

            {/* SUBTAB 2: CHANGE REQUESTS */}
            {overviewSubTab === "CR" && (
              <Card className="border-slate-800 bg-slate-900/60 shadow-lg">
                <CardHeader className="py-3 px-4 border-b border-slate-800 bg-slate-950/60 flex flex-row items-center justify-between space-y-0 rounded-t-xl">
                  <div>
                    <CardTitle className="text-xs font-bold text-foreground flex items-center gap-1.5">
                      <GitPullRequest className="h-4 w-4 text-purple-400" /> Formal Scope Change Requests
                    </CardTitle>
                    <CardDescription className="text-[11px] text-muted-foreground">
                      Quantified contractual modifications with budget &amp; schedule impact
                    </CardDescription>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => setShowCrModal(true)}
                    className="bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs h-7 px-3"
                  >
                    + Draft CR
                  </Button>
                </CardHeader>
                <CardContent className="p-4">
                  {changeRequestsState.length === 0 ? (
                    <div className="py-8 text-center text-xs text-muted-foreground space-y-2">
                      <GitPullRequest className="h-6 w-6 text-purple-400/40 mx-auto" />
                      <p>No change requests recorded for this project yet.</p>
                      <Button size="sm" variant="outline" onClick={() => setShowCrModal(true)} className="text-xs">
                        Create First Change Request
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {changeRequestsState.map(cr => (
                        <div key={cr.id} className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <div className="flex items-center gap-2">
                              <Badge className="bg-purple-500/20 text-purple-300 font-mono text-[10px]">
                                {cr.request_id}
                              </Badge>
                              <span className="font-bold text-xs text-foreground">{cr.title}</span>
                            </div>
                            <Badge
                              variant={cr.status === "APPROVED" ? "success" : cr.status === "REJECTED" ? "destructive" : "warning"}
                              className="text-[10px]"
                            >
                              {cr.status}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground">{cr.description}</p>
                          <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-800/80 flex-wrap gap-2 text-muted-foreground">
                            <div><span className="text-foreground font-semibold">Impact: </span>+{cr.additional_hours}h · +{formatINR(cr.additional_cost)} · +{cr.timeline_impact_days} days</div>
                            <div><span className="text-foreground font-semibold">Requested By: </span>{cr.requested_by} ({cr.date})</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* SUBTAB 3: RISK REGISTER */}
            {overviewSubTab === "RISKS" && (
              <Card className="border-slate-800 bg-slate-900/60 shadow-lg">
                <CardHeader className="py-3 px-4 border-b border-slate-800 bg-slate-950/60 flex flex-row items-center justify-between space-y-0 rounded-t-xl">
                  <div>
                    <CardTitle className="text-xs font-bold text-foreground flex items-center gap-1.5">
                      <ShieldAlert className="h-4 w-4 text-red-400" /> Project Delivery Risk Register
                    </CardTitle>
                    <CardDescription className="text-[11px] text-muted-foreground">
                      Proactive tracking of technical, vendor, schedule, and client friction
                    </CardDescription>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => setShowAddRiskModal(true)}
                    className="bg-red-600 hover:bg-red-700 text-white font-bold text-xs h-7 px-3"
                  >
                    + Log Risk
                  </Button>
                </CardHeader>
                <CardContent className="p-4">
                  {risksState.length === 0 ? (
                    <div className="py-8 text-center text-xs text-muted-foreground">
                      No open risks logged. Project delivery is on track.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {risksState.map(r => (
                        <div key={r.id} className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1.5">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <div className="flex items-center gap-2">
                              <Badge className={cn("text-[9px] font-mono", r.severity === "HIGH" || r.severity === "CRITICAL" ? "bg-red-500/20 text-red-400" : "bg-amber-500/20 text-amber-400")}>
                                {r.severity} SEVERITY
                              </Badge>
                              <span className="font-bold text-xs text-foreground">{r.title}</span>
                            </div>
                            <span className="text-[10px] text-muted-foreground font-mono">Owner: {r.owner}</span>
                          </div>
                          <p className="text-xs text-muted-foreground">{r.description}</p>
                          <div className="p-2 rounded-xl bg-slate-900/90 border border-slate-800 text-[11px] text-emerald-400">
                            <span className="font-bold text-muted-foreground">Mitigation: </span>{r.mitigation}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* SUBTAB 4: DECISION LOG */}
            {overviewSubTab === "DECISIONS" && (
              <Card className="border-slate-800 bg-slate-900/60 shadow-lg">
                <CardHeader className="py-3 px-4 border-b border-slate-800 bg-slate-950/60 flex flex-row items-center justify-between space-y-0 rounded-t-xl">
                  <div>
                    <CardTitle className="text-xs font-bold text-foreground flex items-center gap-1.5">
                      <FileText className="h-4 w-4 text-amber-400" /> Project Decision Log
                    </CardTitle>
                    <CardDescription className="text-[11px] text-muted-foreground">
                      Auditable record of architectural, technical, and commercial decisions
                    </CardDescription>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => setShowAddDecisionModal(true)}
                    className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs h-7 px-3"
                  >
                    + Record Decision
                  </Button>
                </CardHeader>
                <CardContent className="p-4">
                  {decisionsState.length === 0 ? (
                    <div className="py-8 text-center text-xs text-muted-foreground">
                      No architectural decisions recorded yet.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {decisionsState.map(d => (
                        <div key={d.id} className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1.5">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <span className="font-bold text-xs text-foreground">{d.title}</span>
                            <span className="text-[10px] text-muted-foreground font-mono">{d.decision_date} · By {d.decision_owner}</span>
                          </div>
                          <p className="text-xs text-muted-foreground">{d.description}</p>
                          <div className="text-[11px] text-primary pt-0.5">
                            <span className="font-bold text-muted-foreground">Impact: </span>{d.impact}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* SUBTAB 5: HISTORICAL BENCHMARKS */}
            {overviewSubTab === "BENCHMARKS" && (
              <ProjectBenchmarkCard serviceType={projectState.service_type || "INDUSTRIAL_DESIGN"} />
            )}

            {/* SUBTAB 6: RETROSPECTIVE */}
            {overviewSubTab === "RETRO" && (
              <ProjectRetrospectiveView
                projectId={projectState.id}
                projectName={projectState.name}
                quotedPrice={quotedPrice}
                totalEstimatedHours={commercialResult.expectedLaborCost / 1200}
                totalActualHours={commercialResult.actualLaborCost / 1200}
                totalStagesCount={stagesState.length}
                retrospective={retrospectiveState}
                onSave={saved => setRetrospectiveState(saved)}
              />
            )}
          </div>
        </TabsContent>

        {/* ── TAB 2: WORK (3-LEVEL TASK HIERARCHY) ── */}
        <TabsContent value="work" className="space-y-4 animate-fade-in mt-0">
          <TaskTreeClient
            projectId={projectState.id}
            stages={stagesState}
            initialTasks={tasksState}
            initialSubtasks={subtasksState}
            initialMicrotasks={microtasksState}
            timelogs={[]}
            members={[]}
            role={role}
            currentUserId={currentUserId}
            onTasksChange={(updatedTasks, updatedSubtasks, updatedMicrotasks) => {
              setTasksState(updatedTasks)
              setSubtasksState(updatedSubtasks)
              setMicrotasksState(updatedMicrotasks)
            }}
          />
        </TabsContent>

        {/* ── TAB 3: TIMELINE & MILESTONES (GANTT) ── */}
        <TabsContent value="timeline" className="space-y-4 animate-fade-in mt-0">
          <GanttClient
            projectId={projectState.id}
            projectName={projectState.name}
            stages={stagesState}
            invoices={invoicesState}
            role={role}
            onStagesChange={updatedStages => setStagesState(updatedStages)}
          />
        </TabsContent>

        {/* ── TAB 4: CLIENT & CONTRACTS & DISCUSSION HUB ── */}
        <TabsContent value="client" className="space-y-6 animate-fade-in mt-0">
          <ShareLinkClient
            projectId={projectState.id}
            quotedPrice={quotedPrice}
            clientId={client?.id || null}
            clientName={client?.name || null}
            projectName={projectState.name}
          />

          <ProjectDiscussionHub
            projectId={projectState.id}
            projectName={projectState.name}
            clientName={client?.name || "Client Partner"}
            shareToken=""
            stages={stagesState}
            tasks={tasksState}
            assets={initialAssets}
            contracts={contracts}
            initialReviews={reviews}
            expectedClientId={generateClientCredentials(projectState.name, client?.name || "Client Partner").clientId}
            expectedAccessCode={generateClientCredentials(projectState.name, client?.name || "Client Partner").accessCode}
          />

          <ClientReviewPanel
            projectId={projectState.id}
            shareToken=""
            initialReviews={reviews}
            isStudioView={true}
          />

          <ContractManagerClient
            projectId={projectState.id}
            projectName={projectState.name}
            quotedPrice={quotedPrice}
            initialContracts={contracts}
            role={role}
            clientId={client?.id || null}
          />
        </TabsContent>

        {/* ── TAB 5: FINANCE (INVOICES & EXPENSES) ── */}
        <TabsContent value="finance" className="space-y-6 animate-fade-in mt-0">
          <InvoicingClient
            projectId={projectState.id}
            quotedPrice={quotedPrice}
            initialInvoices={invoicesState}
            role={role}
            client={client}
          />

          <ExpenseTrackerClient
            projectId={projectState.id}
            quotedPrice={quotedPrice}
            initialExpenses={expensesState}
            role={role}
          />
        </TabsContent>

        {/* ── TAB 6: FILES & ASSETS ── */}
        <TabsContent value="files" className="space-y-6 animate-fade-in mt-0">
          <AssetLibraryClient
            projectId={projectState.id}
            initialAssets={assetsState}
            role={role}
          />
        </TabsContent>
      </Tabs>

      {/* ── HEALTH SCORE DRILLDOWN MODAL ── */}
      {showHealthModal && (
        <div
          className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in"
          onClick={() => setShowHealthModal(false)}
        >
          <div
            className="bg-slate-900 border border-slate-700 shadow-2xl rounded-2xl max-w-lg w-full p-6 space-y-4 text-foreground animate-in zoom-in-95 duration-200"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <div>
                <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                  <Activity className="h-4 w-4 text-primary" /> Project Health Breakdown ({healthResult.score}/100)
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Deterministic signal analysis across schedule, hours, scope, client reviews, and finance
                </p>
              </div>
              <button onClick={() => setShowHealthModal(false)} className="p-1 rounded-lg hover:bg-slate-800 text-muted-foreground hover:text-foreground">
                <XCircle className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between">
                <span className="font-semibold text-foreground">Base Calculation Score:</span>
                <span className="font-mono font-black text-primary">100 / 100</span>
              </div>

              {healthResult.deductions.length === 0 ? (
                <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-center">
                  ✅ Excellent! Zero point deductions detected. All signals on track.
                </div>
              ) : (
                <div className="space-y-2">
                  <span className="text-[11px] font-bold text-muted-foreground uppercase">Point Deductions Breakdown:</span>
                  {healthResult.deductions.map((d, i) => (
                    <div key={i} className="p-3 rounded-xl bg-slate-950 border border-red-500/20 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-red-400 flex items-center gap-1.5">
                          <AlertTriangle className="h-3.5 w-3.5" /> {d.label}
                        </span>
                        <span className="font-mono font-bold text-red-400">-{d.points} pts</span>
                      </div>
                      <p className="text-[11px] text-muted-foreground">{d.detail}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-800">
              <Button size="sm" onClick={() => setShowHealthModal(false)} className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs">
                Close Breakdown
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ── CHANGE REQUEST CREATION MODAL ── */}
      <ChangeRequestModal
        projectId={projectState.id}
        isOpen={showCrModal}
        onClose={() => setShowCrModal(false)}
        onCreated={handleCrCreated}
      />

      {/* ── ADD RISK MODAL ── */}
      {showAddRiskModal && (
        <div
          className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in"
          onClick={() => setShowAddRiskModal(false)}
        >
          <div
            className="bg-slate-900 border border-slate-700 shadow-2xl rounded-2xl max-w-md w-full p-6 space-y-4 text-foreground animate-in zoom-in-95 duration-200"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-red-400" /> Log Project Risk
              </h3>
              <button onClick={() => setShowAddRiskModal(false)} className="p-1 rounded-lg hover:bg-slate-800 text-muted-foreground hover:text-foreground">
                <XCircle className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateRisk} className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-foreground">Risk Title *</label>
                <input
                  required
                  placeholder="e.g. Mold Tooling Slide Lead-Time"
                  value={newRiskTitle}
                  onChange={e => setNewRiskTitle(e.target.value)}
                  className="w-full h-8 px-3 rounded-lg border border-slate-700 bg-slate-950 text-foreground text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-foreground">Description</label>
                <textarea
                  rows={2}
                  placeholder="Describe potential impact on timeline or quality..."
                  value={newRiskDesc}
                  onChange={e => setNewRiskDesc(e.target.value)}
                  className="w-full p-2 rounded-lg border border-slate-700 bg-slate-950 text-foreground text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-foreground">Severity Level</label>
                <select
                  value={newRiskSeverity}
                  onChange={e => setNewRiskSeverity(e.target.value as any)}
                  className="w-full h-8 px-3 rounded-lg border border-slate-700 bg-slate-950 text-foreground text-xs"
                >
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                  <option value="CRITICAL">Critical</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-foreground">Mitigation Strategy</label>
                <input
                  placeholder="e.g. Schedule secondary SLA prototype shop"
                  value={newRiskMitigation}
                  onChange={e => setNewRiskMitigation(e.target.value)}
                  className="w-full h-8 px-3 rounded-lg border border-slate-700 bg-slate-950 text-foreground text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                <Button type="button" variant="ghost" size="sm" onClick={() => setShowAddRiskModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm" className="bg-red-600 hover:bg-red-700 text-white font-bold text-xs">
                  Save Risk
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── ADD DECISION MODAL ── */}
      {showAddDecisionModal && (
        <div
          className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in"
          onClick={() => setShowAddDecisionModal(false)}
        >
          <div
            className="bg-slate-900 border border-slate-700 shadow-2xl rounded-2xl max-w-md w-full p-6 space-y-4 text-foreground animate-in zoom-in-95 duration-200"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                <FileText className="h-4 w-4 text-amber-400" /> Record Project Decision
              </h3>
              <button onClick={() => setShowAddDecisionModal(false)} className="p-1 rounded-lg hover:bg-slate-800 text-muted-foreground hover:text-foreground">
                <XCircle className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateDecision} className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-foreground">Decision Title *</label>
                <input
                  required
                  placeholder="e.g. Adopt Matte Anodized Aluminum 6061-T6"
                  value={newDecTitle}
                  onChange={e => setNewDecTitle(e.target.value)}
                  className="w-full h-8 px-3 rounded-lg border border-slate-700 bg-slate-950 text-foreground text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-foreground">Description &amp; Rationale</label>
                <textarea
                  rows={2}
                  placeholder="Why was this chosen over alternatives?..."
                  value={newDecDesc}
                  onChange={e => setNewDecDesc(e.target.value)}
                  className="w-full p-2 rounded-lg border border-slate-700 bg-slate-950 text-foreground text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-foreground">Impact on Scope / Architecture</label>
                <input
                  placeholder="e.g. Enclosure thermal dissipation + weight target"
                  value={newDecImpact}
                  onChange={e => setNewDecImpact(e.target.value)}
                  className="w-full h-8 px-3 rounded-lg border border-slate-700 bg-slate-950 text-foreground text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                <Button type="button" variant="ghost" size="sm" onClick={() => setShowAddDecisionModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm" className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs">
                  Save Decision
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
