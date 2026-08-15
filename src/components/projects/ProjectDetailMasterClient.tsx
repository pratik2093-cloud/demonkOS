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
import { generateClientCredentials } from "@/lib/client_portal_security"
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
  const [showPricingWaterfall, setShowPricingWaterfall] = useState(false)

  // ── Mutable Live State Synchronized Across All Tabs ──
  const [projectState, setProjectState] = useState(project)
  const [stagesState, setStagesState] = useState<Stage[]>(initialStages)
  const [tasksState, setTasksState] = useState<Task[]>(initialTasks)
  const [subtasksState, setSubtasksState] = useState<SubTask[]>(initialSubtasks)
  const [microtasksState, setMicrotasksState] = useState<MicroTask[]>(initialMicrotasks)
  const [invoicesState, setInvoicesState] = useState<any[]>(initialInvoices)
  const [expensesState, setExpensesState] = useState<Expense[]>(initialExpenses)
  const [assetsState, setAssetsState] = useState<any[]>(initialAssets)

  // ── Dynamic Live KPI Calculations ──
  const quotedPrice = Number(projectState.quoted_price || 485000)
  const totalInvoiced = invoicesState.reduce((sum, inv) => sum + Number(inv.total_amount || inv.amount || 0), 0)
  const totalPaid = invoicesState
    .filter(i => i.status === "PAID")
    .reduce((sum, inv) => sum + Number(inv.total_amount || inv.amount || 0), 0)
  const outstanding = Math.max(0, quotedPrice - totalPaid)
  const totalExpenses = expensesState.reduce((sum, exp) => sum + Number(exp.amount || 0), 0)
  const netMargin = quotedPrice - totalExpenses
  const marginPct = quotedPrice > 0 ? Math.round((netMargin / quotedPrice) * 100) : 35

  const totalTasksCount = tasksState.length
  const completedTasksCount = tasksState.filter(t => t.status === "DONE").length
  const progressPct =
    totalTasksCount > 0 ? Math.round((completedTasksCount / totalTasksCount) * 100) : 0

  const currentStage = stagesState[0]?.stage_name || "Discovery & Scoping"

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
              <Badge className="bg-primary/20 text-primary border-primary/30 text-xs px-3 py-1 font-bold">
                {projectState.status || "IN_PROGRESS"}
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

        {/* ── TAB 1: OVERVIEW & SCOPING (DYNAMIC LIVE KPIs) ── */}
        <TabsContent value="overview" className="space-y-6 animate-fade-in mt-0">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Project Delivery Health */}
            <Card className="border-slate-800 bg-slate-900/60 shadow-lg">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" /> Delivery Health &amp; Stage
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-xs">
                <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-800 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Current Phase:</span>
                    <span className="font-semibold text-foreground">{currentStage}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Stages Count:</span>
                    <span className="font-semibold text-foreground">{stagesState.length} Stages</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Health Rating:</span>
                    <span className="text-emerald-400 font-bold">● Healthy (On Track)</span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-muted-foreground">
                    <span>Task Completion Progress</span>
                    <span className="font-mono font-bold text-foreground">
                      {completedTasksCount} / {totalTasksCount} ({progressPct}%)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div className="h-full bg-emerald-500 rounded-full transition-all duration-500" style={{ width: `${progressPct}%` }} />
                  </div>
                </div>

                <Button
                  size="sm"
                  onClick={() => setActiveTab("work")}
                  className="w-full bg-slate-800 hover:bg-slate-700 text-foreground font-semibold text-xs flex items-center justify-center gap-1.5"
                >
                  <FolderKanban className="h-3.5 w-3.5 text-primary" /> View Work &amp; Tasks ➔
                </Button>
              </CardContent>
            </Card>

            {/* Financial Overview Card */}
            <Card className="border-slate-800 bg-slate-900/60 shadow-lg">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                  <DollarSign className="h-4 w-4 text-primary" /> Commercials &amp; Cashflow
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-xs">
                <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-800 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Contract Quoted:</span>
                    <span className="font-mono font-bold text-primary">{formatINR(quotedPrice)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Invoiced Amount:</span>
                    <span className="font-mono font-bold text-foreground">{formatINR(totalInvoiced)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Paid Collections:</span>
                    <span className="font-mono font-bold text-emerald-400">{formatINR(totalPaid)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Outstanding Due:</span>
                    <span className="font-mono font-bold text-destructive">{formatINR(outstanding)}</span>
                  </div>
                </div>

                <Button
                  size="sm"
                  onClick={() => setActiveTab("finance")}
                  className="w-full bg-slate-800 hover:bg-slate-700 text-foreground font-semibold text-xs flex items-center justify-center gap-1.5"
                >
                  <DollarSign className="h-3.5 w-3.5 text-emerald-400" /> Manage Invoices &amp; Expenses ➔
                </Button>
              </CardContent>
            </Card>

            {/* Quick Actions & Timeline Sync Card */}
            <Card className="border-slate-800 bg-slate-900/60 shadow-lg">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                  <Zap className="h-4 w-4 text-amber-400" /> Rapid Studio Actions
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <Button
                  onClick={() => setActiveTab("timeline")}
                  className="w-full justify-between bg-slate-950/80 border border-slate-800 hover:bg-slate-800 text-foreground font-semibold text-xs h-10"
                >
                  <span className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-primary" /> Auto-Schedule Milestones
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                </Button>
                <Button
                  onClick={() => setActiveTab("client")}
                  className="w-full justify-between bg-slate-950/80 border border-slate-800 hover:bg-slate-800 text-foreground font-semibold text-xs h-10"
                >
                  <span className="flex items-center gap-2">
                    <Shield className="h-4 w-4 text-emerald-400" /> Client E-Sign &amp; Review
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                </Button>
                <Button
                  onClick={() => setActiveTab("files")}
                  className="w-full justify-between bg-slate-950/80 border border-slate-800 hover:bg-slate-800 text-foreground font-semibold text-xs h-10"
                >
                  <span className="flex items-center gap-2">
                    <FolderOpen className="h-4 w-4 text-blue-400" /> Project Assets &amp; Figma
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Mathematical Scoping & Profitability Engine */}
          <Card className="border-slate-800 bg-slate-900/60 shadow-lg">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                    <TrendingUp className="h-4 w-4 text-primary" /> Studio Profitability &amp; Scoping Model
                  </CardTitle>
                  <CardDescription>Real-time profitability margin and pricing waterfall</CardDescription>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setShowPricingWaterfall(!showPricingWaterfall)}
                  className="text-xs text-primary font-semibold hover:bg-slate-800 flex items-center gap-1"
                >
                  {showPricingWaterfall ? "Hide Scoping Engine" : "View Scoping Engine"}
                  <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", showPricingWaterfall && "rotate-180")} />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
                  <span className="text-muted-foreground block text-[10px]">Quoted Value</span>
                  <span className="font-mono font-bold text-primary text-sm">{formatINR(quotedPrice)}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
                  <span className="text-muted-foreground block text-[10px]">Actual Expenses</span>
                  <span className="font-mono font-bold text-foreground text-sm">{formatINR(totalExpenses)}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
                  <span className="text-muted-foreground block text-[10px]">Net Studio Margin</span>
                  <span className="font-mono font-bold text-emerald-400 text-sm">{formatINR(netMargin)}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
                  <span className="text-muted-foreground block text-[10px]">Margin Pct</span>
                  <span className="font-mono font-bold text-emerald-400 text-sm">{marginPct}%</span>
                </div>
              </div>

              {/* Collapsible Scoping Engine */}
              {showPricingWaterfall && (
                <div className="p-4 rounded-xl bg-slate-950/90 border border-slate-800 space-y-3 animate-fade-in text-xs">
                  <h4 className="font-bold text-foreground text-xs flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-primary" /> Mathematical Scoping &amp; Pricing Waterfall
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-[11px]">
                    <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 space-y-0.5">
                      <span className="text-muted-foreground block">1. Direct Labour Cost</span>
                      <span className="font-mono font-bold text-foreground">
                        {formatINR(Math.round(quotedPrice * 0.65))}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 space-y-0.5">
                      <span className="text-muted-foreground block">2. Target Profit Margin (25%)</span>
                      <span className="font-mono font-bold text-emerald-400">
                        {formatINR(Math.round(quotedPrice * 0.25))}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 space-y-0.5">
                      <span className="text-muted-foreground block">3. Studio Overhead (5%)</span>
                      <span className="font-mono font-bold text-foreground">
                        {formatINR(Math.round(quotedPrice * 0.05))}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 space-y-0.5">
                      <span className="text-muted-foreground block">4. Risk Buffer (10%)</span>
                      <span className="font-mono font-bold text-amber-400">
                        {formatINR(Math.round(quotedPrice * 0.1))}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── TAB 2: WORK (3-LEVEL TASK HIERARCHY WITH PRE-TASKS) ── */}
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
            expectedClientId={generateClientCredentials(projectState.id, client?.id).clientId}
            expectedAccessCode={generateClientCredentials(projectState.id, client?.id).accessCode}
          />

          <ContractManagerClient
            projectId={projectState.id}
            projectName={projectState.name}
            quotedPrice={quotedPrice}
            clientId={client?.id || null}
            initialContracts={contracts}
            role={role}
          />
        </TabsContent>

        {/* ── TAB 5: FINANCE & INVOICES ── */}
        <TabsContent value="finance" className="space-y-6 animate-fade-in mt-0">
          <InvoicingClient
            projectId={projectState.id}
            quotedPrice={quotedPrice}
            initialInvoices={invoicesState}
            client={client}
            role={role}
            onInvoicesChange={updatedInvoices => setInvoicesState(updatedInvoices)}
          />
          <ExpenseTrackerClient
            projectId={projectState.id}
            quotedPrice={quotedPrice}
            initialExpenses={expensesState}
            role={role}
            onExpensesChange={updatedExpenses => setExpensesState(updatedExpenses)}
          />
        </TabsContent>

        {/* ── TAB 6: FILES & ASSETS ── */}
        <TabsContent value="files" className="space-y-4 animate-fade-in mt-0">
          <AssetLibraryClient
            projectId={projectState.id}
            initialAssets={assetsState}
            role={role}
          />
        </TabsContent>
      </Tabs>
    </div>
  )
}
