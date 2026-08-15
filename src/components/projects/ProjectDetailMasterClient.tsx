"use client"

import { useState } from "react"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ContextualAddMenu } from "@/components/common/ContextualAddMenu"
import { TaskTreeClient } from "@/components/tasks/TaskTreeClient"
import { GanttClient } from "@/components/gantt/GanttClient"
import { InvoicingClient } from "@/components/invoices/InvoicingClient"
import { ExpenseTrackerClient } from "@/components/expenses/ExpenseTrackerClient"
import { AssetLibraryClient } from "@/components/assets/AssetLibraryClient"
import { ShareLinkClient } from "@/components/share/ShareLinkClient"
import { ContractManagerClient } from "@/components/contracts/ContractManagerClient"
import { ClientReviewPanel } from "@/components/share/ClientReviewPanel"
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
  stages,
  tasks,
  subtasks,
  microtasks,
  invoices,
  expenses,
  assets,
  contracts,
  reviews,
  role,
  currentUserId,
  initialTab = "overview",
}: Props) {
  const [activeTab, setActiveTab] = useState<string>(initialTab)
  const [showPricingWaterfall, setShowPricingWaterfall] = useState(false)

  const quotedPrice = Number(project.quoted_price || 485000)
  const totalInvoiced = invoices.reduce((sum, inv) => sum + Number(inv.total_amount || 0), 0)
  const totalPaid = invoices.filter(i => i.status === "PAID").reduce((sum, inv) => sum + Number(inv.total_amount || 0), 0)
  const outstanding = quotedPrice - totalPaid
  const totalExpenses = expenses.reduce((sum, exp) => sum + Number(exp.amount || 0), 0)
  const netMargin = quotedPrice - totalExpenses
  const marginPct = quotedPrice > 0 ? Math.round((netMargin / quotedPrice) * 100) : 35

  const totalTasksCount = tasks.length || 6
  const completedTasksCount = tasks.filter(t => t.status === "DONE").length
  const progressPct = totalTasksCount > 0 ? Math.round((completedTasksCount / totalTasksCount) * 100) : 40

  const currentStage = stages[0]?.stage_name || "Core Execution"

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

        <div className="flex items-center gap-2 flex-wrap">
          <ContextualAddMenu context="PROJECT" projectId={project.id} />
          <Button
            size="sm"
            onClick={() => setActiveTab("work")}
            className="h-8 px-3 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs flex items-center gap-1.5 shadow-md"
          >
            <Play className="h-3 w-3 fill-current" /> Start Work
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setActiveTab("client")}
            className="h-8 px-3 rounded-xl border-slate-700 text-xs font-semibold flex items-center gap-1.5"
          >
            <Share2 className="h-3.5 w-3.5" /> Share with Client
          </Button>
        </div>
      </div>

      {/* ── PROJECT HERO HEADER CARD ── */}
      <Card className="border-slate-800 bg-slate-900/90 shadow-xl overflow-hidden">
        <CardContent className="p-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            {/* Left Info */}
            <div className="space-y-2">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-2xl font-bold text-foreground tracking-tight">{project.name}</h1>
                <Badge className="bg-primary/20 text-primary border-primary/30 font-mono text-xs">
                  {String(project.service_type || "DIGITAL_PRODUCT").replace(/_/g, " ")}
                </Badge>
                <Badge
                  variant={project.status === "DELIVERED" ? "default" : "secondary"}
                  className="text-xs"
                >
                  {project.status || "IN_PROGRESS"}
                </Badge>
                <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                  <span className="h-2 w-2 rounded-full bg-emerald-400"></span>
                  <span>Health: On Track</span>
                </div>
              </div>

              <p className="text-xs text-muted-foreground flex items-center gap-3">
                <span>Client: <strong className="text-foreground">{client?.name || "Client"}</strong></span>
                <span>•</span>
                <span>Current Stage: <strong className="text-primary">{currentStage}</strong></span>
                <span>•</span>
                <span>Quoted: <strong className="text-foreground font-mono">{formatINR(quotedPrice)}</strong></span>
              </p>
            </div>

            {/* Right: Progress Donut & Quick Stats */}
            <div className="flex items-center gap-6 border-t lg:border-t-0 lg:border-l border-slate-800 pt-4 lg:pt-0 lg:pl-6">
              <div className="text-center">
                <span className="text-2xl font-mono font-black text-primary">{progressPct}%</span>
                <span className="text-[10px] text-muted-foreground block font-medium">Completed</span>
              </div>
              <div className="text-center">
                <span className="text-2xl font-mono font-black text-emerald-400">{marginPct}%</span>
                <span className="text-[10px] text-muted-foreground block font-medium">Net Margin</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ── MASTER 6 CONTEXTUAL TABS ── */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <div className="p-1 bg-slate-900/90 border border-slate-800 rounded-2xl shadow-md flex items-center justify-start overflow-x-auto hide-scrollbar">
          <TabsList className="bg-transparent gap-1">
            <TabsTrigger value="overview" className="flex items-center gap-1.5 text-xs px-3.5 py-2">
              <FolderKanban className="h-4 w-4 text-primary" /> Overview
            </TabsTrigger>
            <TabsTrigger value="work" className="flex items-center gap-1.5 text-xs px-3.5 py-2">
              <Layers className="h-4 w-4 text-emerald-400" /> Work &amp; Tasks ({tasks.length})
            </TabsTrigger>
            <TabsTrigger value="timeline" className="flex items-center gap-1.5 text-xs px-3.5 py-2">
              <Calendar className="h-4 w-4 text-blue-400" /> Timeline (Gantt)
            </TabsTrigger>
            <TabsTrigger value="client" className="flex items-center gap-1.5 text-xs px-3.5 py-2">
              <Users className="h-4 w-4 text-purple-400" /> Client &amp; Contracts
            </TabsTrigger>
            <TabsTrigger value="finance" className="flex items-center gap-1.5 text-xs px-3.5 py-2">
              <DollarSign className="h-4 w-4 text-emerald-400" /> Finance &amp; Invoices
            </TabsTrigger>
            <TabsTrigger value="files" className="flex items-center gap-1.5 text-xs px-3.5 py-2">
              <FolderOpen className="h-4 w-4 text-amber-400" /> Files &amp; Assets ({assets.length})
            </TabsTrigger>
          </TabsList>
        </div>

        {/* ── TAB 1: OVERVIEW ── */}
        <TabsContent value="overview" className="space-y-6 animate-fade-in mt-0">
          {/* 3 KPI Overview Banners */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="border-slate-800 bg-slate-900/80 p-4 space-y-1">
              <span className="text-[10px] text-muted-foreground uppercase font-mono">Current Stage Progress</span>
              <p className="text-base font-bold text-foreground">{currentStage}</p>
              <div className="w-full bg-slate-950 rounded-full h-1.5 overflow-hidden mt-2">
                <div className="bg-primary h-full rounded-full" style={{ width: `${progressPct}%` }} />
              </div>
            </Card>

            <Card className="border-slate-800 bg-slate-900/80 p-4 space-y-1">
              <span className="text-[10px] text-muted-foreground uppercase font-mono">Financial Milestone</span>
              <p className="text-base font-mono font-bold text-primary">{formatINR(totalPaid)} Collected</p>
              <span className="text-[11px] text-muted-foreground font-mono block">
                {formatINR(outstanding)} outstanding balance
              </span>
            </Card>

            <Card className="border-slate-800 bg-slate-900/80 p-4 space-y-1">
              <span className="text-[10px] text-muted-foreground uppercase font-mono">Next Deliverable</span>
              <p className="text-base font-bold text-foreground">Interactive Demo Signoff</p>
              <span className="text-[11px] text-amber-400 font-semibold block">Due this Thursday</span>
            </Card>
          </div>

          {/* Financial Snapshot Card with Collapsible Calculation Waterfall */}
          <Card className="border-slate-800 bg-slate-900/80 shadow-lg">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <DollarSign className="h-4 w-4 text-emerald-400" /> Project Financial Snapshot
                </CardTitle>
                <CardDescription>Live revenue, collected funds, expenses, and net margin</CardDescription>
              </div>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setShowPricingWaterfall(!showPricingWaterfall)}
                className="text-xs text-primary flex items-center gap-1 font-semibold"
              >
                <span>{showPricingWaterfall ? "Hide Calculation Waterfall" : "View Calculation Waterfall"}</span>
                <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", showPricingWaterfall && "rotate-180")} />
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center text-xs">
                <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
                  <span className="text-muted-foreground block text-[10px]">Quoted Value</span>
                  <span className="font-mono font-bold text-foreground text-sm">{formatINR(quotedPrice)}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
                  <span className="text-muted-foreground block text-[10px]">Collected</span>
                  <span className="font-mono font-bold text-emerald-400 text-sm">{formatINR(totalPaid)}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
                  <span className="text-muted-foreground block text-[10px]">Outstanding</span>
                  <span className="font-mono font-bold text-destructive text-sm">{formatINR(outstanding)}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
                  <span className="text-muted-foreground block text-[10px]">Actual Expenses</span>
                  <span className="font-mono font-bold text-foreground text-sm">{formatINR(totalExpenses)}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
                  <span className="text-muted-foreground block text-[10px]">Net Margin</span>
                  <span className="font-mono font-bold text-emerald-400 text-sm">{marginPct}%</span>
                </div>
              </div>

              {/* Collapsible Mathematical Pricing Waterfall Engine */}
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

        {/* ── TAB 2: WORK (3-LEVEL TASK HIERARCHY) ── */}
        <TabsContent value="work" className="space-y-4 animate-fade-in mt-0">
          <TaskTreeClient
            projectId={project.id}
            stages={stages}
            initialTasks={tasks}
            initialSubtasks={subtasks}
            initialMicrotasks={microtasks}
            timelogs={[]}
            members={[]}
            role={role}
            currentUserId={currentUserId}
          />
        </TabsContent>

        {/* ── TAB 3: TIMELINE (GANTT) ── */}
        <TabsContent value="timeline" className="space-y-4 animate-fade-in mt-0">
          <GanttClient
            projectId={project.id}
            projectName={project.name}
            stages={stages}
            role={role}
          />
        </TabsContent>

        {/* ── TAB 4: CLIENT & CONTRACTS ── */}
        <TabsContent value="client" className="space-y-6 animate-fade-in mt-0">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ShareLinkClient projectId={project.id} quotedPrice={quotedPrice} />
            <ClientReviewPanel
              projectId={project.id}
              shareToken="share-demo-token"
              initialReviews={reviews}
              isStudioView={true}
            />
          </div>
          <ContractManagerClient
            projectId={project.id}
            projectName={project.name}
            quotedPrice={quotedPrice}
            clientId={client?.id || null}
            initialContracts={contracts}
            role={role}
          />
        </TabsContent>

        {/* ── TAB 5: FINANCE & INVOICES ── */}
        <TabsContent value="finance" className="space-y-6 animate-fade-in mt-0">
          <InvoicingClient
            projectId={project.id}
            quotedPrice={quotedPrice}
            initialInvoices={invoices}
            client={client}
            role={role}
          />
          <ExpenseTrackerClient
            projectId={project.id}
            quotedPrice={quotedPrice}
            initialExpenses={expenses}
            role={role}
          />
        </TabsContent>

        {/* ── TAB 6: FILES & ASSETS ── */}
        <TabsContent value="files" className="space-y-4 animate-fade-in mt-0">
          <AssetLibraryClient
            projectId={project.id}
            initialAssets={assets}
            role={role}
          />
        </TabsContent>
      </Tabs>
    </div>
  )
}
