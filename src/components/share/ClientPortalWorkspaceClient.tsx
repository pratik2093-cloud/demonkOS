"use client"

import { useState, useEffect } from "react"
import {
  CheckCircle2,
  Clock,
  CircleDashed,
  Lock,
  Unlock,
  Shield,
  ExternalLink,
  MessageSquare,
  AlertCircle,
  FileText,
  Layers,
  Send,
  Sparkles,
  FolderOpen,
  Eye,
  Check,
  ChevronRight,
  LogOut,
  Calendar,
  Building2,
  RefreshCw,
  X,
  Plus,
  GitPullRequest,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { getClientRequests, createClientRequest, ClientRequest } from "@/lib/operations_store"

export interface ProjectStage {
  id: string
  stage_name: string
  sort_order: number
  progress: number
  start_date: string | null
  end_date: string | null
}

export interface ProjectTask {
  id: string
  name: string
  status: string
  priority?: string
  stage_id?: string | null
}

export interface ProjectAsset {
  id: string
  name: string
  asset_type: string
  url: string | null
  category: string
  created_at: string
}

export interface ProjectContract {
  id: string
  title: string
  contract_type: string
  contract_number: string
  status: string
  signing_token: string | null
  signed_at: string | null
  created_at: string
}

export interface ClientReviewItem {
  id: string
  project_id: string
  share_token: string
  asset_id: string | null
  status: string
  comment: string
  reviewer_name: string
  created_at: string
}

interface ClientPortalWorkspaceClientProps {
  token: string
  project: {
    id: string
    name: string
    service_type: string
    status: string
    deadline: string | null
    quoted_price: number
    client?: {
      id: string
      name: string
      industry: string
      contact_person?: string
      email?: string
    } | null
  }
  initialStages: ProjectStage[]
  initialTasks: ProjectTask[]
  initialAssets: ProjectAsset[]
  initialContracts: ProjectContract[]
  initialReviews: ClientReviewItem[]
  expectedClientId: string
  expectedAccessCode: string
}

export function ClientPortalWorkspaceClient({
  token,
  project,
  initialStages,
  initialTasks,
  initialAssets,
  initialContracts,
  initialReviews,
  expectedClientId,
  expectedAccessCode,
}: ClientPortalWorkspaceClientProps) {
  // Authentication State
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false)
  const [isCheckingAuth, setIsCheckingAuth] = useState<boolean>(true)
  const [loginClientId, setLoginClientId] = useState<string>("")
  const [loginAccessCode, setLoginAccessCode] = useState<string>("")
  const [authError, setAuthError] = useState<string>("")
  const [isSubmittingAuth, setIsSubmittingAuth] = useState<boolean>(false)

  // Workspace View State
  const [activeTab, setActiveTab] = useState<"milestones" | "tasks" | "links" | "docs" | "feedback" | "requests">("milestones")
  const [stages, setStages] = useState<ProjectStage[]>(initialStages)
  const [tasks, setTasks] = useState<ProjectTask[]>(initialTasks)
  const [assets, setAssets] = useState<ProjectAsset[]>(initialAssets)
  const [contracts, setContracts] = useState<ProjectContract[]>(initialContracts)
  const [reviews, setReviews] = useState<ClientReviewItem[]>(initialReviews)
  const [requests, setRequests] = useState<ClientRequest[]>(() => getClientRequests(project.id))

  // Milestone Feedback Modal State
  const [activeReviewStage, setActiveReviewStage] = useState<ProjectStage | null>(null)
  const [reviewerName, setReviewerName] = useState<string>(project.client?.contact_person || "")
  const [reviewDecision, setReviewDecision] = useState<"APPROVED" | "NEEDS_REVISION" | "COMMENT">("APPROVED")
  const [reviewComment, setReviewComment] = useState<string>("")
  const [isSubmittingReview, setIsSubmittingReview] = useState<boolean>(false)
  const [reviewSuccessMsg, setReviewSuccessMsg] = useState<string>("")
  const [reviewErrorMsg, setReviewErrorMsg] = useState<string>("")

  // New Client Request Modal State
  const [showSubmitReqModal, setShowSubmitReqModal] = useState<boolean>(false)
  const [reqTitle, setReqTitle] = useState<string>("")
  const [reqDesc, setReqDesc] = useState<string>("")
  const [reqPriority, setReqPriority] = useState<"LOW" | "MEDIUM" | "HIGH" | "URGENT">("MEDIUM")
  const [reqDesiredDate, setReqDesiredDate] = useState<string>("")
  const [isSubmittingReq, setIsSubmittingReq] = useState<boolean>(false)
  const [reqSuccessMsg, setReqSuccessMsg] = useState<string>("")

  // Check persistent session on mount
  useEffect(() => {
    try {
      const sessionKey = `demonk_portal_auth_${token}`
      const savedAuth = sessionStorage.getItem(sessionKey)
      if (savedAuth === "true") {
        setIsAuthenticated(true)
      }
    } catch (e) {
      console.warn("Session storage not available:", e)
    } finally {
      setIsCheckingAuth(false)
    }
  }, [token])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setAuthError("")

    if (!loginClientId.trim() || !loginAccessCode.trim()) {
      setAuthError("Please enter your Client Access ID and Password.")
      return
    }

    setIsSubmittingAuth(true)

    try {
      const res = await fetch(`/api/share/${token}/auth`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId: loginClientId.trim(),
          accessCode: loginAccessCode.trim(),
        }),
      })

      if (res.ok) {
        setIsAuthenticated(true)
        try {
          sessionStorage.setItem(`demonk_portal_auth_${token}`, "true")
        } catch (e) {}
      } else {
        const data = await res.json()
        setAuthError(data.error || "Authentication failed. Please verify your credentials.")
      }
    } catch (err) {
      setAuthError("Network error. Please try again.")
    } finally {
      setIsSubmittingAuth(false)
    }
  }

  const handleLogout = () => {
    setIsAuthenticated(false)
    try {
      sessionStorage.removeItem(`demonk_portal_auth_${token}`)
    } catch (e) {}
  }

  const handleMilestoneReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!reviewerName.trim() || !reviewComment.trim()) {
      setReviewErrorMsg("Please enter your name and feedback comments.")
      return
    }

    setIsSubmittingReview(true)
    setReviewErrorMsg("")

    try {
      const stageReference = activeReviewStage ? `[${activeReviewStage.stage_name}]` : ""
      const fullComment = stageReference ? `${stageReference} ${reviewComment.trim()}` : reviewComment.trim()

      const res = await fetch("/api/client-reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: project.id,
          shareToken: token,
          assetId: activeReviewStage?.id || null,
          status: reviewDecision,
          comment: fullComment,
          reviewerName: reviewerName.trim(),
        }),
      })

      if (res.ok) {
        const saved = await res.json()
        setReviews(prev => [saved, ...prev])
        setReviewSuccessMsg("Milestone feedback and sign-off recorded successfully!")
        setReviewComment("")
        setTimeout(() => {
          setReviewSuccessMsg("")
          setActiveReviewStage(null)
        }, 2000)
      } else {
        const err = await res.json()
        setReviewErrorMsg(err.error || "Failed to submit milestone review.")
      }
    } catch (err) {
      setReviewErrorMsg("Network error while recording review.")
    } finally {
      setIsSubmittingReview(false)
    }
  }

  // Quick stats calculation
  const totalTasks = tasks.length
  const doneTasks = tasks.filter(t => t.status === "DONE" || t.status === "COMPLETED").length
  const inProgressTasks = tasks.filter(t => t.status === "IN_PROGRESS").length
  const todoTasks = tasks.filter(t => t.status === "TODO" || t.status === "PENDING").length
  const overallProgress =
    stages.length > 0
      ? Math.round(stages.reduce((acc, s) => acc + (s.progress || 0), 0) / stages.length)
      : totalTasks > 0
      ? Math.round((doneTasks / totalTasks) * 100)
      : 0

  const approvedReviewsCount = reviews.filter(r => r.status === "APPROVED").length
  const revisionReviewsCount = reviews.filter(r => r.status === "NEEDS_REVISION").length

  // ─────────────────────────────────────────────────────────────────────────────
  // 1. LOGIN GATE VIEW (IF NOT AUTHENTICATED)
  // ─────────────────────────────────────────────────────────────────────────────
  if (!isAuthenticated && !isCheckingAuth) {
    return (
      <div className="min-h-screen bg-slate-900 text-slate-100 flex items-center justify-center p-4 selection:bg-primary/20">
        <div className="fixed inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-800 via-slate-900 to-slate-950" />

        <div className="w-full max-w-md bg-slate-900/90 border border-slate-800 rounded-2xl shadow-2xl p-6 sm:p-8 space-y-6 backdrop-blur-xl">
          {/* Studio Brand Header */}
          <div className="text-center space-y-2">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-primary/20 text-primary font-bold text-lg mb-2 shadow-inner border border-primary/30">
              d
            </div>
            <h1 className="text-xl font-bold tracking-tight text-white flex items-center justify-center gap-2">
              <Shield className="w-4 h-4 text-primary" /> deMONK Client Portal
            </h1>
            <p className="text-xs text-slate-400">
              Secure client access for <strong className="text-slate-200">{project.name}</strong>
            </p>
          </div>

          {authError && (
            <div className="p-3 text-xs bg-red-500/10 border border-red-500/30 text-red-400 rounded-lg flex items-center gap-2 animate-in fade-in">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{authError}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs text-slate-300">Client Access ID</Label>
              <Input
                type="text"
                placeholder="e.g. DEMONK-CLI-5862"
                value={loginClientId}
                onChange={e => setLoginClientId(e.target.value)}
                required
                className="h-10 text-sm bg-slate-950 border-slate-800 text-white focus:border-primary font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs text-slate-300">Access Password / Passcode</Label>
              <Input
                type="password"
                placeholder="Enter password provided by studio"
                value={loginAccessCode}
                onChange={e => setLoginAccessCode(e.target.value)}
                required
                className="h-10 text-sm bg-slate-950 border-slate-800 text-white focus:border-primary font-mono"
              />
            </div>

            <Button
              type="submit"
              disabled={isSubmittingAuth}
              className="w-full h-10 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs tracking-wide uppercase transition-all shadow-md mt-2"
            >
              {isSubmittingAuth ? (
                <span className="flex items-center gap-2">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Verifying Credentials...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Lock className="w-3.5 h-3.5" /> Unlock Project Workspace
                </span>
              )}
            </Button>
          </form>

          <div className="pt-4 border-t border-slate-800/80 text-center space-y-1.5">
            <p className="text-[11px] text-slate-500">
              Need access credentials? Reach out to your designated deMONK Studio Director.
            </p>
            <div className="flex items-center justify-center gap-1.5 text-[10px] text-slate-600 font-mono">
              <Shield className="w-3 h-3 text-emerald-500/70" /> End-to-End Encrypted Client Session
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 2. AUTHENTICATED CLIENT WORKSPACE VIEW
  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-primary/20 pb-20">
      {/* Top Client Navbar */}
      <header className="sticky top-0 z-30 bg-slate-900/90 backdrop-blur-md border-b border-slate-800/80 shadow-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center font-bold text-sm shadow-sm">
              d
            </div>
            <div>
              <span className="font-bold text-sm text-white tracking-tight flex items-center gap-1.5">
                deMONK <span className="text-primary font-mono text-xs font-normal">CLIENT PORTAL</span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-mono">
              <Shield className="w-3.5 h-3.5" />
              <span>{project.client?.name || "Client Verified"}</span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              className="h-8 text-xs text-slate-400 hover:text-white hover:bg-slate-800 flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
        {/* Project Hero Header */}
        <div className="p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900 to-slate-950 border border-slate-800 shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 p-8 pointer-events-none opacity-5">
            <Sparkles className="w-64 h-64 text-primary" />
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
            <div className="space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge className="bg-primary/20 text-primary border-primary/30 text-[10px] uppercase font-mono px-2 py-0.5">
                  {project.service_type?.replace(/_/g, " ")}
                </Badge>
                {project.client?.industry && (
                  <Badge variant="outline" className="text-[10px] text-slate-400 border-slate-700">
                    <Building2 className="w-3 h-3 mr-1" /> {project.client.industry}
                  </Badge>
                )}
                <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 text-[10px] font-mono">
                  {project.status?.replace(/_/g, " ")}
                </Badge>
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">{project.name}</h1>
              <p className="text-xs text-slate-400">
                Client Organization: <strong className="text-slate-200">{project.client?.name || "Client Partner"}</strong> · Managed by deMONK Studio
              </p>
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-center">
                <span className="text-[10px] font-mono text-slate-400 uppercase block">Progress</span>
                <span className="text-lg font-bold font-mono text-primary">{overallProgress}%</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-center">
                <span className="text-[10px] font-mono text-slate-400 uppercase block">Milestones</span>
                <span className="text-lg font-bold font-mono text-white">{stages.length} Stages</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-center">
                <span className="text-[10px] font-mono text-slate-400 uppercase block">Tasks</span>
                <span className="text-lg font-bold font-mono text-emerald-400">{doneTasks}/{totalTasks} Done</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-center">
                <span className="text-[10px] font-mono text-slate-400 uppercase block">Sign-offs</span>
                <span className="text-lg font-bold font-mono text-blue-400">{approvedReviewsCount} Approved</span>
              </div>
            </div>
          </div>
        </div>

        {/* Tab Navigation Menu */}
        <div className="flex items-center gap-1.5 border-b border-slate-800 pb-2 overflow-x-auto">
          <Button
            variant={activeTab === "milestones" ? "default" : "ghost"}
            size="sm"
            onClick={() => setActiveTab("milestones")}
            className={cn(
              "text-xs font-semibold rounded-lg h-9 gap-1.5",
              activeTab === "milestones" ? "bg-primary text-primary-foreground shadow" : "text-slate-400 hover:text-white"
            )}
          >
            <Layers className="w-3.5 h-3.5" /> Milestones &amp; Approvals ({stages.length})
          </Button>

          <Button
            variant={activeTab === "tasks" ? "default" : "ghost"}
            size="sm"
            onClick={() => setActiveTab("tasks")}
            className={cn(
              "text-xs font-semibold rounded-lg h-9 gap-1.5",
              activeTab === "tasks" ? "bg-primary text-primary-foreground shadow" : "text-slate-400 hover:text-white"
            )}
          >
            <CheckCircle2 className="w-3.5 h-3.5" /> Task Updates ({totalTasks})
          </Button>

          <Button
            variant={activeTab === "links" ? "default" : "ghost"}
            size="sm"
            onClick={() => setActiveTab("links")}
            className={cn(
              "text-xs font-semibold rounded-lg h-9 gap-1.5",
              activeTab === "links" ? "bg-primary text-primary-foreground shadow" : "text-slate-400 hover:text-white"
            )}
          >
            <ExternalLink className="w-3.5 h-3.5" /> Project Deliverables &amp; Links ({assets.length})
          </Button>

          <Button
            variant={activeTab === "docs" ? "default" : "ghost"}
            size="sm"
            onClick={() => setActiveTab("docs")}
            className={cn(
              "text-xs font-semibold rounded-lg h-9 gap-1.5",
              activeTab === "docs" ? "bg-primary text-primary-foreground shadow" : "text-slate-400 hover:text-white"
            )}
          >
            <FileText className="w-3.5 h-3.5" /> Shared SOW &amp; Documents ({contracts.length})
          </Button>

          <Button
            variant={activeTab === "feedback" ? "default" : "ghost"}
            size="sm"
            onClick={() => setActiveTab("feedback")}
            className={cn(
              "text-xs font-semibold rounded-lg h-9 gap-1.5",
              activeTab === "feedback" ? "bg-primary text-primary-foreground shadow" : "text-slate-400 hover:text-white"
            )}
          >
            <MessageSquare className="w-3.5 h-3.5" /> Feedback Timeline ({reviews.length})
          </Button>

          <Button
            variant={activeTab === "requests" ? "default" : "ghost"}
            size="sm"
            onClick={() => setActiveTab("requests")}
            className={cn(
              "text-xs font-semibold rounded-lg h-9 gap-1.5",
              activeTab === "requests" ? "bg-primary text-primary-foreground shadow" : "text-slate-400 hover:text-white"
            )}
          >
            <GitPullRequest className="w-3.5 h-3.5" /> Requests &amp; Scope ({requests.length})
          </Button>
        </div>

        {/* ── TAB 1: MILESTONES & APPROVALS ── */}
        {activeTab === "milestones" && (
          <div className="space-y-4 animate-in fade-in duration-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <Layers className="w-4 h-4 text-primary" /> Project Milestones &amp; Client Sign-off
                </h2>
                <p className="text-xs text-slate-400">
                  Review deliverable stages, track live completion progress, and submit sign-offs or revision notes.
                </p>
              </div>

              <div className="flex items-center gap-2">
                {approvedReviewsCount > 0 && (
                  <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 text-xs">
                    <Check className="w-3.5 h-3.5 mr-1" /> {approvedReviewsCount} Stage Sign-off{approvedReviewsCount > 1 ? "s" : ""}
                  </Badge>
                )}
                {revisionReviewsCount > 0 && (
                  <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30 text-xs">
                    <AlertCircle className="w-3.5 h-3.5 mr-1" /> {revisionReviewsCount} Revision Note{revisionReviewsCount > 1 ? "s" : ""}
                  </Badge>
                )}
              </div>
            </div>

            <div className="space-y-4">
              {stages.map((stage, idx) => {
                const stageReviews = reviews.filter(
                  r => r.asset_id === stage.id || r.comment.includes(stage.stage_name)
                )
                const isStageApproved = stageReviews.some(r => r.status === "APPROVED")
                const hasRevisions = stageReviews.some(r => r.status === "NEEDS_REVISION")

                return (
                  <Card key={stage.id} className="border-slate-800 bg-slate-900/80 shadow-lg overflow-hidden">
                    <CardHeader className="pb-3 border-b border-slate-800/80">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span className="w-7 h-7 rounded-lg bg-slate-800 text-primary font-mono font-bold text-xs flex items-center justify-center">
                            #{stage.sort_order || idx + 1}
                          </span>
                          <div>
                            <CardTitle className="text-sm font-bold text-white flex items-center gap-2">
                              {stage.stage_name}
                              {isStageApproved ? (
                                <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 text-[10px]">
                                  ✅ Client Approved
                                </Badge>
                              ) : hasRevisions ? (
                                <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30 text-[10px]">
                                  ⚠️ Revision Requested
                                </Badge>
                              ) : stage.progress >= 100 ? (
                                <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30 text-[10px]">
                                  Ready for Review
                                </Badge>
                              ) : (
                                <Badge variant="outline" className="text-[10px] text-slate-400 border-slate-700">
                                  In Progress
                                </Badge>
                              )}
                            </CardTitle>
                            <CardDescription className="text-xs text-slate-400">
                              {stage.start_date ? `Timeline: ${stage.start_date} → ${stage.end_date || "Ongoing"}` : "Scheduled deliverable milestone"}
                            </CardDescription>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            onClick={() => {
                              setActiveReviewStage(stage)
                              setReviewDecision("APPROVED")
                            }}
                            className="h-8 text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm flex items-center gap-1.5"
                          >
                            <Check className="w-3.5 h-3.5" /> Approve Milestone
                          </Button>

                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setActiveReviewStage(stage)
                              setReviewDecision("NEEDS_REVISION")
                            }}
                            className="h-8 text-xs font-semibold border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800 flex items-center gap-1.5"
                          >
                            <MessageSquare className="w-3.5 h-3.5" /> Leave Feedback
                          </Button>
                        </div>
                      </div>
                    </CardHeader>

                    <CardContent className="p-5 space-y-4">
                      {/* Milestone Progress Bar */}
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs font-mono">
                          <span className="text-slate-400">Deliverable Completion:</span>
                          <span className="text-primary font-bold">{stage.progress || 0}%</span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-slate-950 overflow-hidden border border-slate-800">
                          <div
                            className="h-full bg-primary rounded-full transition-all duration-700"
                            style={{ width: `${stage.progress || 0}%` }}
                          />
                        </div>
                      </div>

                      {/* Milestone Feedback Thread if any */}
                      {stageReviews.length > 0 && (
                        <div className="pt-3 border-t border-slate-800 space-y-2">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                            Milestone Feedback &amp; Decision Record:
                          </span>
                          <div className="space-y-2">
                            {stageReviews.map(r => (
                              <div
                                key={r.id}
                                className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 flex items-start justify-between gap-3 text-xs"
                              >
                                <div className="space-y-1">
                                  <div className="flex items-center gap-2">
                                    <span className="font-semibold text-white">{r.reviewer_name}</span>
                                    <Badge
                                      variant={r.status === "APPROVED" ? "success" : "warning"}
                                      className="text-[9px] py-0"
                                    >
                                      {r.status.replace(/_/g, " ")}
                                    </Badge>
                                  </div>
                                  <p className="text-slate-300 text-xs">{r.comment}</p>
                                </div>
                                <span className="text-[10px] text-slate-500 font-mono shrink-0">
                                  {new Date(r.created_at).toLocaleDateString()}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </div>
        )}

        {/* ── TAB 2: TASK UPDATES ── */}
        {activeTab === "tasks" && (
          <div className="space-y-4 animate-in fade-in duration-200">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-primary" /> Live Task Updates &amp; Execution Breakdown
              </h2>
              <p className="text-xs text-slate-400">
                Detailed view of what the design engineering team is currently executing across all stages.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
                  <span>To Do</span>
                  <CircleDashed className="w-4 h-4 text-slate-500" />
                </div>
                <span className="text-2xl font-bold font-mono text-white">{todoTasks}</span>
              </div>

              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-xs text-blue-400 font-mono">
                  <span>In Progress</span>
                  <Clock className="w-4 h-4 text-blue-400" />
                </div>
                <span className="text-2xl font-bold font-mono text-blue-400">{inProgressTasks}</span>
              </div>

              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-xs text-emerald-400 font-mono">
                  <span>Completed</span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                </div>
                <span className="text-2xl font-bold font-mono text-emerald-400">{doneTasks}</span>
              </div>
            </div>

            <Card className="border-slate-800 bg-slate-900/80 shadow-lg">
              <CardContent className="p-0">
                <div className="divide-y divide-slate-800/80">
                  {tasks.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-500">No tasks logged yet for this project.</div>
                  ) : (
                    tasks.map(t => (
                      <div key={t.id} className="p-4 flex items-center justify-between gap-4 hover:bg-slate-800/30 transition-colors">
                        <div className="flex items-center gap-3">
                          {t.status === "DONE" || t.status === "COMPLETED" ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                          ) : t.status === "IN_PROGRESS" ? (
                            <Clock className="w-4 h-4 text-blue-400 shrink-0" />
                          ) : (
                            <CircleDashed className="w-4 h-4 text-slate-500 shrink-0" />
                          )}
                          <span className={cn("text-xs font-semibold text-white", (t.status === "DONE" || t.status === "COMPLETED") && "line-through text-slate-400")}>
                            {t.name}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          {t.priority && (
                            <Badge variant="outline" className="text-[10px] font-mono border-slate-700 text-slate-400">
                              {t.priority}
                            </Badge>
                          )}
                          <Badge
                            variant={
                              t.status === "DONE" || t.status === "COMPLETED"
                                ? "success"
                                : t.status === "IN_PROGRESS"
                                ? "info"
                                : "secondary"
                            }
                            className="text-[10px] font-mono"
                          >
                            {t.status.replace(/_/g, " ")}
                          </Badge>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* ── TAB 3: PROJECT DELIVERABLES & LINKS ── */}
        {activeTab === "links" && (
          <div className="space-y-4 animate-in fade-in duration-200">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <ExternalLink className="w-4 h-4 text-primary" /> Project Links &amp; Live Deliverables
              </h2>
              <p className="text-xs text-slate-400">
                Direct access to interactive Figma prototypes, 3D CAD deliverable packages, live staging environments, and specs.
              </p>
            </div>

            {assets.length === 0 ? (
              <Card className="border-slate-800 bg-slate-900/80 p-8 text-center space-y-2">
                <FolderOpen className="w-10 h-10 text-slate-600 mx-auto" />
                <h3 className="font-bold text-sm text-white">No External Links Published Yet</h3>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                  Your design team will publish direct Figma prototypes, Drive CAD packages, and staging links here.
                </p>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {assets.map(ast => (
                  <Card
                    key={ast.id}
                    className="border-slate-800 bg-slate-900/90 shadow-lg hover:border-slate-700 transition-all flex flex-col justify-between"
                  >
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between mb-2">
                        <Badge className="bg-primary/20 text-primary border-primary/30 text-[10px] font-mono">
                          {ast.asset_type || "LINK"}
                        </Badge>
                        <Badge variant="outline" className="text-[10px] text-slate-400 border-slate-700">
                          {ast.category || "DELIVERABLE"}
                        </Badge>
                      </div>
                      <CardTitle className="text-sm font-bold text-white">{ast.name}</CardTitle>
                      <CardDescription className="text-xs text-slate-400 truncate">
                        {ast.url || "Attached cloud asset"}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="pt-0">
                      {ast.url ? (
                        <a
                          href={ast.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full h-8 text-xs font-semibold bg-primary hover:bg-primary/90 text-primary-foreground flex items-center justify-center gap-1.5 rounded-md shadow-sm transition-colors"
                        >
                          <ExternalLink className="w-3.5 h-3.5" /> Open Deliverable ↗
                        </a>
                      ) : (
                        <div className="w-full h-8 text-xs bg-slate-900 border border-slate-800 text-slate-500 rounded-md flex items-center justify-center">
                          Asset Attached in Vault
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── TAB 4: SHARED DOCUMENTS & SOW VAULT ── */}
        {activeTab === "docs" && (
          <div className="space-y-4 animate-in fade-in duration-200">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <FileText className="w-4 h-4 text-primary" /> Shared SOW &amp; Legal Agreements
              </h2>
              <p className="text-xs text-slate-400">
                Official Statements of Work (SOW), Master Services Agreements (MSA), and digital audit documents.
              </p>
            </div>

            {contracts.length === 0 ? (
              <Card className="border-slate-800 bg-slate-900/80 p-8 text-center space-y-2">
                <FileText className="w-10 h-10 text-slate-600 mx-auto" />
                <h3 className="font-bold text-sm text-white">No Signed Documents Attached</h3>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                  Official Statement of Work contracts and governance agreements will be accessible here.
                </p>
              </Card>
            ) : (
              <div className="space-y-3">
                {contracts.map(cnt => (
                  <Card key={cnt.id} className="border-slate-800 bg-slate-900/80 shadow-md">
                    <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-white">{cnt.title || "Project SOW Agreement"}</span>
                          <Badge
                            variant={cnt.status === "SIGNED" ? "success" : "secondary"}
                            className="text-[10px] font-mono"
                          >
                            {cnt.status?.replace(/_/g, " ") || "DRAFT"}
                          </Badge>
                        </div>
                        <p className="text-xs text-slate-400 font-mono">
                          Ref #{cnt.contract_number} · Contract Type: {cnt.contract_type || "SOW"}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        {cnt.signing_token && (
                          <a
                            href={`/share/contract/${cnt.signing_token}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="h-8 px-3 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 rounded-md flex items-center gap-1.5 transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" /> View / E-Sign Contract ↗
                          </a>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── TAB 5: FEEDBACK & REVIEW TIMELINE ── */}
        {activeTab === "feedback" && (
          <div className="space-y-4 animate-in fade-in duration-200">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-primary" /> Client Communication &amp; Feedback Audit
                </h2>
                <p className="text-xs text-slate-400">
                  Chronological record of all milestone sign-offs, revision requests, and studio notes.
                </p>
              </div>

              <Button
                size="sm"
                onClick={() => {
                  setActiveReviewStage(stages[0] || null)
                  setReviewDecision("COMMENT")
                }}
                className="h-8 text-xs font-semibold bg-primary hover:bg-primary/90 text-primary-foreground flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" /> Add Project Note
              </Button>
            </div>

            <Card className="border-slate-800 bg-slate-900/80 shadow-lg">
              <CardContent className="p-5">
                {reviews.length === 0 ? (
                  <div className="py-12 text-center text-xs text-slate-500">
                    No review feedback logged yet. Use the "Approve Milestone" or "Leave Feedback" buttons on any milestone to start the thread.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {reviews.map(r => (
                      <div
                        key={r.id}
                        className="p-4 rounded-xl bg-slate-950 border border-slate-800/80 space-y-2 hover:border-slate-700 transition-colors"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs text-white">{r.reviewer_name}</span>
                            <Badge
                              variant={
                                r.status === "APPROVED"
                                  ? "success"
                                  : r.status === "NEEDS_REVISION"
                                  ? "warning"
                                  : "secondary"
                              }
                              className="text-[10px]"
                            >
                              {r.status?.replace(/_/g, " ")}
                            </Badge>
                          </div>
                          <span className="text-[10px] text-slate-500 font-mono">
                            {new Date(r.created_at).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}
                          </span>
                        </div>

                        <p className="text-xs text-slate-300 leading-relaxed">{r.comment}</p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* ── TAB 6: CLIENT REQUESTS & SCOPE MODIFICATIONS ── */}
        {activeTab === "requests" && (
          <div className="space-y-4 animate-in fade-in duration-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <GitPullRequest className="w-4 h-4 text-primary" /> Scope Requests &amp; Change Submissions
                </h2>
                <p className="text-xs text-slate-400">
                  Submit functional additions or modification requests directly to the studio engineering team.
                </p>
              </div>

              <Button
                size="sm"
                onClick={() => setShowSubmitReqModal(true)}
                className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs h-8 gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" /> Submit New Request
              </Button>
            </div>

            <Card className="border-slate-800 bg-slate-900/80 shadow-lg">
              <CardContent className="p-4">
                {requests.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-400 space-y-2">
                    <GitPullRequest className="w-8 h-8 text-primary/40 mx-auto" />
                    <p className="font-semibold text-white">No Scope Requests Submitted</p>
                    <p className="text-[11px]">Have a new feature or design modification? Submit a request above.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {requests.map(req => (
                      <div key={req.id} className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-2">
                            <Badge className={cn("text-[9px] font-mono", req.priority === "HIGH" || req.priority === "URGENT" ? "bg-red-500/20 text-red-400" : "bg-primary/20 text-primary")}>
                              {req.priority}
                            </Badge>
                            <span className="font-bold text-xs text-white">{req.title}</span>
                          </div>
                          <Badge
                            variant={req.status === "INCLUDED" ? "success" : req.status === "CHANGE_REQUEST" ? "warning" : "secondary"}
                            className="text-[10px]"
                          >
                            {req.status?.replace(/_/g, " ")}
                          </Badge>
                        </div>
                        <p className="text-xs text-slate-300">{req.description}</p>
                        <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-800/80">
                          <span>Target Date: {req.desired_date || "Flexible"}</span>
                          <span>Submitted: {new Date(req.created_at).toLocaleDateString()}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </main>

      {/* Milestone Feedback Modal */}
      {activeReviewStage && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in"
          onClick={() => setActiveReviewStage(null)}
        >
          <div
            className="bg-slate-900 border border-primary/50 shadow-2xl rounded-2xl max-w-lg w-full p-6 space-y-4 text-slate-100"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="font-bold text-sm text-white flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-primary" /> Milestone Review &amp; Feedback
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Milestone: <strong className="text-primary">{activeReviewStage.stage_name}</strong>
                </p>
              </div>
              <button
                onClick={() => setActiveReviewStage(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {reviewErrorMsg && (
              <div className="p-2.5 text-xs bg-red-500/10 border border-red-500/30 text-red-400 rounded-md">
                {reviewErrorMsg}
              </div>
            )}

            {reviewSuccessMsg && (
              <div className="p-2.5 text-xs bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-md flex items-center gap-2">
                <Check className="w-4 h-4" />
                {reviewSuccessMsg}
              </div>
            )}

            <form onSubmit={handleMilestoneReviewSubmit} className="space-y-4 text-xs">
              <div className="space-y-1.5">
                <Label className="text-slate-300">Your Full Name / Designation *</Label>
                <Input
                  placeholder="e.g. Rahul Sharma (Client Lead)"
                  value={reviewerName}
                  onChange={e => setReviewerName(e.target.value)}
                  required
                  className="h-9 text-xs bg-slate-950 border-slate-800"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-slate-300">Decision &amp; Action</Label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setReviewDecision("APPROVED")}
                    className={cn(
                      "h-9 px-2 text-xs font-semibold rounded-lg border transition-all flex items-center justify-center gap-1.5",
                      reviewDecision === "APPROVED"
                        ? "bg-emerald-600 text-white border-emerald-500 shadow-sm"
                        : "bg-slate-950 border-slate-800 text-slate-400 hover:text-white"
                    )}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                  </button>

                  <button
                    type="button"
                    onClick={() => setReviewDecision("NEEDS_REVISION")}
                    className={cn(
                      "h-9 px-2 text-xs font-semibold rounded-lg border transition-all flex items-center justify-center gap-1.5",
                      reviewDecision === "NEEDS_REVISION"
                        ? "bg-amber-600 text-white border-amber-500 shadow-sm"
                        : "bg-slate-950 border-slate-800 text-slate-400 hover:text-white"
                    )}
                  >
                    <AlertCircle className="w-3.5 h-3.5" /> Revisions
                  </button>

                  <button
                    type="button"
                    onClick={() => setReviewDecision("COMMENT")}
                    className={cn(
                      "h-9 px-2 text-xs font-semibold rounded-lg border transition-all flex items-center justify-center gap-1.5",
                      reviewDecision === "COMMENT"
                        ? "bg-blue-600 text-white border-blue-500 shadow-sm"
                        : "bg-slate-950 border-slate-800 text-slate-400 hover:text-white"
                    )}
                  >
                    <MessageSquare className="w-3.5 h-3.5" /> Note
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-slate-300">Feedback Comments &amp; Instructions *</Label>
                <textarea
                  rows={4}
                  placeholder="Provide detailed milestone feedback, approval confirmation, or specific revision requests..."
                  value={reviewComment}
                  onChange={e => setReviewComment(e.target.value)}
                  required
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:ring-1 focus:ring-primary resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                <Button type="button" variant="ghost" size="sm" onClick={() => setActiveReviewStage(null)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isSubmittingReview}
                  className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  {isSubmittingReview ? "Recording..." : "Submit Decision"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Submit Client Request Modal */}
      {showSubmitReqModal && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in"
          onClick={() => setShowSubmitReqModal(false)}
        >
          <div
            className="bg-slate-900 border border-primary/50 shadow-2xl rounded-2xl max-w-lg w-full p-6 space-y-4 text-slate-100"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="font-bold text-sm text-white flex items-center gap-2">
                  <GitPullRequest className="w-4 h-4 text-primary" /> Submit Project Request
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Propose functional changes, new screens, CAD updates, or additional scope items
                </p>
              </div>
              <button
                onClick={() => setShowSubmitReqModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {reqSuccessMsg && (
              <div className="p-2.5 text-xs bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-md flex items-center gap-2">
                <Check className="w-4 h-4" />
                {reqSuccessMsg}
              </div>
            )}

            <form
              onSubmit={async e => {
                e.preventDefault()
                if (!reqTitle.trim() || !reqDesc.trim()) return
                setIsSubmittingReq(true)
                try {
                  const res = await fetch("/api/operations/client-requests", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      project_id: project.id,
                      title: reqTitle.trim(),
                      description: reqDesc.trim(),
                      priority: reqPriority,
                      desired_date: reqDesiredDate || null,
                      status: "NEW",
                    }),
                  })
                  if (res.ok) {
                    const created = await res.json()
                    setRequests(prev => [created, ...prev])
                    setReqSuccessMsg("Request submitted successfully to studio team!")
                    setTimeout(() => {
                      setReqSuccessMsg("")
                      setShowSubmitReqModal(false)
                      setReqTitle("")
                      setReqDesc("")
                    }, 1500)
                  }
                } catch (_) {}
                setIsSubmittingReq(false)
              }}
              className="space-y-4 text-xs"
            >
              <div className="space-y-1.5">
                <Label className="text-slate-300">Request Summary / Title *</Label>
                <Input
                  placeholder="e.g. Add quick-release latch to battery cover"
                  value={reqTitle}
                  onChange={e => setReqTitle(e.target.value)}
                  required
                  className="h-9 text-xs bg-slate-950 border-slate-800"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-slate-300">Detailed Description &amp; Requirements *</Label>
                <textarea
                  rows={4}
                  placeholder="Describe what needs to be designed, modified, or delivered..."
                  value={reqDesc}
                  onChange={e => setReqDesc(e.target.value)}
                  required
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:ring-1 focus:ring-primary resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-slate-300">Priority Level</Label>
                  <select
                    value={reqPriority}
                    onChange={e => setReqPriority(e.target.value as any)}
                    className="w-full h-9 px-3 rounded-lg border border-slate-800 bg-slate-950 text-white text-xs"
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="URGENT">Urgent</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-slate-300">Desired Completion Date</Label>
                  <Input
                    type="date"
                    value={reqDesiredDate}
                    onChange={e => setReqDesiredDate(e.target.value)}
                    className="h-9 text-xs bg-slate-950 border-slate-800"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                <Button type="button" variant="ghost" size="sm" onClick={() => setShowSubmitReqModal(false)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isSubmittingReq}
                  className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  {isSubmittingReq ? "Submitting..." : "Submit Request"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
