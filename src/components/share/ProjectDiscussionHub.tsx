"use client"

import { useState } from "react"
import {
  MessageSquare,
  CheckCircle2,
  AlertCircle,
  Send,
  Eye,
  Layers,
  Sparkles,
  RefreshCw,
  Clock,
  User,
  Shield,
  ExternalLink,
  Laptop,
  Smartphone,
  ChevronDown,
  ChevronRight,
  Filter,
  FileText,
  CornerDownRight,
  Plus,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"
import { ClientPortalWorkspaceClient } from "./ClientPortalWorkspaceClient"

export interface DiscussionMessage {
  id: string
  project_id: string
  share_token: string
  asset_id: string | null
  status: string
  comment: string
  reviewer_name: string
  created_at: string
}

interface ProjectDiscussionHubProps {
  projectId: string
  projectName: string
  clientName: string
  shareToken: string
  stages: any[]
  tasks: any[]
  assets: any[]
  contracts: any[]
  initialReviews: DiscussionMessage[]
  expectedClientId: string
  expectedAccessCode: string
  currentUserName?: string
}

export function ProjectDiscussionHub({
  projectId,
  projectName,
  clientName,
  shareToken,
  stages = [],
  tasks = [],
  assets = [],
  contracts = [],
  initialReviews = [],
  expectedClientId,
  expectedAccessCode,
  currentUserName = "Pratik Jagtap (Studio Director)",
}: ProjectDiscussionHubProps) {
  const [viewMode, setViewMode] = useState<"discussion" | "preview">("discussion")
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">("desktop")

  const [reviews, setReviews] = useState<DiscussionMessage[]>(initialReviews)
  const [selectedStageFilter, setSelectedStageFilter] = useState<string>("ALL")
  const [replyingTo, setReplyingTo] = useState<DiscussionMessage | null>(null)

  // Studio Message Composer State
  const [composerStageId, setComposerStageId] = useState<string>(stages[0]?.id || "")
  const [composerType, setComposerType] = useState<"STUDIO_UPDATE" | "DELIVERABLE_READY" | "COMMENT">("STUDIO_UPDATE")
  const [composerMessage, setComposerMessage] = useState<string>("")
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)
  const [successToast, setSuccessToast] = useState<string>("")
  const [errorToast, setErrorToast] = useState<string>("")

  // Filter reviews
  const filteredReviews = reviews.filter(r => {
    if (selectedStageFilter === "ALL") return true
    if (selectedStageFilter === "GENERAL") return !r.asset_id
    return r.asset_id === selectedStageFilter || r.comment.toLowerCase().includes(selectedStageFilter.toLowerCase())
  })

  const approvedCount = reviews.filter(r => r.status === "APPROVED").length
  const revisionCount = reviews.filter(r => r.status === "NEEDS_REVISION").length
  const studioRepliesCount = reviews.filter(r => r.status === "STUDIO_UPDATE" || r.status === "STUDIO_REPLY" || r.status === "DELIVERABLE_READY").length

  const handlePostStudioMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!composerMessage.trim()) {
      setErrorToast("Please enter a message or update note.")
      return
    }

    setIsSubmitting(true)
    setErrorToast("")

    try {
      const selectedStage = stages.find(s => s.id === composerStageId)
      const stagePrefix = selectedStage ? `[${selectedStage.stage_name}]` : "[General Update]"
      const replyPrefix = replyingTo ? `↳ Replying to ${replyingTo.reviewer_name}: ` : ""
      const fullComment = `${stagePrefix} ${replyPrefix}${composerMessage.trim()}`

      const res = await fetch("/api/client-reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          shareToken: shareToken || "direct",
          assetId: composerStageId || null,
          status: composerType,
          comment: fullComment,
          reviewerName: currentUserName,
        }),
      })

      if (res.ok) {
        const saved = await res.json()
        setReviews(prev => [saved, ...prev])
        setComposerMessage("")
        setReplyingTo(null)
        setSuccessToast("Studio update & discussion note posted to client portal!")
        setTimeout(() => setSuccessToast(""), 3500)
      } else {
        const err = await res.json()
        setErrorToast(err.error || "Failed to post message.")
      }
    } catch (err) {
      setErrorToast("Network error. Please try again.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Top Bar Switcher: Studio Discussion Hub vs Live Client Portal Preview */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl bg-slate-900 border border-slate-800 shadow-sm">
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant={viewMode === "discussion" ? "default" : "ghost"}
            onClick={() => setViewMode("discussion")}
            className={cn(
              "h-8 text-xs font-semibold rounded-lg flex items-center gap-1.5",
              viewMode === "discussion" ? "bg-primary text-primary-foreground shadow" : "text-muted-foreground hover:text-foreground"
            )}
          >
            <MessageSquare className="w-3.5 h-3.5" /> Two-Way Client Discussion ({reviews.length})
          </Button>

          <Button
            size="sm"
            variant={viewMode === "preview" ? "default" : "ghost"}
            onClick={() => setViewMode("preview")}
            className={cn(
              "h-8 text-xs font-semibold rounded-lg flex items-center gap-1.5",
              viewMode === "preview" ? "bg-primary text-primary-foreground shadow" : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Eye className="w-3.5 h-3.5" /> Live Client Portal Simulator
          </Button>
        </div>

        <div className="flex items-center gap-2">
          {viewMode === "preview" ? (
            <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-lg border border-slate-800">
              <Button
                size="sm"
                variant={previewDevice === "desktop" ? "secondary" : "ghost"}
                onClick={() => setPreviewDevice("desktop")}
                className="h-6 text-[11px] px-2"
              >
                <Laptop className="w-3 h-3 mr-1" /> Desktop
              </Button>
              <Button
                size="sm"
                variant={previewDevice === "mobile" ? "secondary" : "ghost"}
                onClick={() => setPreviewDevice("mobile")}
                className="h-6 text-[11px] px-2"
              >
                <Smartphone className="w-3 h-3 mr-1" /> Mobile
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs font-mono">
              <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 text-[10px]">
                ✅ {approvedCount} Sign-offs
              </Badge>
              {revisionCount > 0 && (
                <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30 text-[10px]">
                  ⚠️ {revisionCount} Revisions
                </Badge>
              )}
            </div>
          )}

          {shareToken && (
            <a
              href={`/share/${shareToken}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center h-8 px-3 text-xs font-semibold rounded-md border border-slate-800 hover:bg-slate-800 text-muted-foreground hover:text-foreground transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5 mr-1" /> Open Client URL ↗
            </a>
          )}
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────────────────
          VIEW 1: TWO-WAY PROJECT DISCUSSION & MILESTONE COMMUNICATION HUB
      ───────────────────────────────────────────────────────────────────────── */}
      {viewMode === "discussion" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Discussion Timeline & Filter */}
          <div className="lg:col-span-2 space-y-4">
            {/* Filter Bar */}
            <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-900/80 border border-slate-800 text-xs">
              <div className="flex items-center gap-2">
                <Filter className="w-3.5 h-3.5 text-muted-foreground" />
                <span className="text-muted-foreground font-semibold">Filter Milestone:</span>
                <select
                  value={selectedStageFilter}
                  onChange={e => setSelectedStageFilter(e.target.value)}
                  className="h-7 text-xs bg-slate-950 border border-slate-800 rounded-md px-2 text-foreground font-medium"
                >
                  <option value="ALL">All Project Communications ({reviews.length})</option>
                  <option value="GENERAL">General Discussions</option>
                  {stages.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.stage_name}
                    </option>
                  ))}
                </select>
              </div>

              <span className="text-[10px] text-muted-foreground font-mono">
                Showing {filteredReviews.length} messages
              </span>
            </div>

            {/* Conversation Stream */}
            <div className="space-y-3">
              {filteredReviews.length === 0 ? (
                <Card className="border-slate-800 bg-slate-900/60 p-8 text-center space-y-2">
                  <MessageSquare className="w-10 h-10 text-slate-600 mx-auto" />
                  <h3 className="font-bold text-sm text-foreground">No Discussion Messages Yet</h3>
                  <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                    Post a project update, milestone announcement, or question using the composer on the right.
                  </p>
                </Card>
              ) : (
                filteredReviews.map(r => {
                  const isStudio =
                    r.status === "STUDIO_UPDATE" ||
                    r.status === "STUDIO_REPLY" ||
                    r.status === "DELIVERABLE_READY" ||
                    r.reviewer_name?.toLowerCase().includes("studio") ||
                    r.reviewer_name?.toLowerCase().includes("director") ||
                    r.reviewer_name?.toLowerCase().includes("pratik")

                  const isApproved = r.status === "APPROVED"
                  const isRevision = r.status === "NEEDS_REVISION"

                  return (
                    <div
                      key={r.id}
                      className={cn(
                        "p-4 rounded-xl border transition-all space-y-2.5",
                        isStudio
                          ? "bg-slate-900/95 border-primary/40 shadow-sm ml-4 sm:ml-8"
                          : "bg-slate-950/90 border-slate-800 mr-4 sm:mr-8"
                      )}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <div
                            className={cn(
                              "w-6 h-6 rounded-full flex items-center justify-center font-bold text-[10px]",
                              isStudio ? "bg-primary text-primary-foreground" : "bg-slate-800 text-slate-300"
                            )}
                          >
                            {isStudio ? "OS" : "CL"}
                          </div>
                          <span className="font-bold text-xs text-foreground">{r.reviewer_name}</span>

                          <Badge
                            variant={
                              isApproved
                                ? "success"
                                : isRevision
                                ? "warning"
                                : isStudio
                                ? "default"
                                : "secondary"
                            }
                            className="text-[9px] py-0 font-mono"
                          >
                            {isApproved
                              ? "✅ Milestone Sign-off"
                              : isRevision
                              ? "⚠️ Revisions Requested"
                              : r.status === "DELIVERABLE_READY"
                              ? "🚀 Deliverable Ready"
                              : r.status.replace(/_/g, " ")}
                          </Badge>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-muted-foreground font-mono">
                            {new Date(r.created_at).toLocaleString([], { dateStyle: "short", timeStyle: "short" })}
                          </span>
                          {!isStudio && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setReplyingTo(r)
                                if (r.asset_id) setComposerStageId(r.asset_id)
                              }}
                              className="h-6 text-[10px] px-2 text-primary hover:text-primary-foreground hover:bg-primary/20 flex items-center gap-1"
                            >
                              <CornerDownRight className="w-3 h-3" /> Reply
                            </Button>
                          )}
                        </div>
                      </div>

                      <p className="text-xs text-foreground/90 leading-relaxed pl-8">{r.comment}</p>
                    </div>
                  )
                })
              )}
            </div>
          </div>

          {/* Right Column: Studio Fast Composer */}
          <div className="space-y-4">
            <Card className="border-slate-800 bg-slate-900/90 shadow-xl sticky top-4">
              <CardHeader className="pb-3 border-b border-slate-800/80">
                <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                  <Send className="w-4 h-4 text-primary" /> Post Studio Update / Reply
                </CardTitle>
                <CardDescription className="text-xs text-muted-foreground">
                  Message is immediately delivered to the client portal
                </CardDescription>
              </CardHeader>

              <CardContent className="p-4 space-y-4">
                {successToast && (
                  <div className="p-2.5 text-xs bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-md flex items-center gap-1.5 animate-in fade-in">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    {successToast}
                  </div>
                )}

                {errorToast && (
                  <div className="p-2.5 text-xs bg-destructive/10 border border-destructive/30 text-destructive rounded-md animate-in fade-in">
                    {errorToast}
                  </div>
                )}

                {replyingTo && (
                  <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between text-xs">
                    <div className="space-y-0.5 truncate">
                      <span className="text-[10px] text-primary font-bold block">
                        Replying to {replyingTo.reviewer_name}:
                      </span>
                      <p className="text-[11px] text-muted-foreground truncate">"{replyingTo.comment}"</p>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setReplyingTo(null)}
                      className="h-6 text-[10px] px-1 text-muted-foreground"
                    >
                      Clear
                    </Button>
                  </div>
                )}

                <form onSubmit={handlePostStudioMessage} className="space-y-3.5 text-xs">
                  <div className="space-y-1">
                    <Label className="text-[11px]">Related Milestone / Stage</Label>
                    <select
                      value={composerStageId}
                      onChange={e => setComposerStageId(e.target.value)}
                      className="w-full h-8 text-xs bg-slate-950 border border-slate-800 rounded-md px-2 text-foreground"
                    >
                      <option value="">General Project Discussion</option>
                      {stages.map(s => (
                        <option key={s.id} value={s.id}>
                          {s.stage_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-[11px]">Update Type</Label>
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setComposerType("STUDIO_UPDATE")}
                        className={cn(
                          "h-8 px-2 text-[10px] font-semibold rounded-md border transition-all",
                          composerType === "STUDIO_UPDATE"
                            ? "bg-primary text-primary-foreground border-primary shadow"
                            : "bg-slate-950 border-slate-800 text-muted-foreground hover:text-foreground"
                        )}
                      >
                        Studio Note
                      </button>
                      <button
                        type="button"
                        onClick={() => setComposerType("DELIVERABLE_READY")}
                        className={cn(
                          "h-8 px-2 text-[10px] font-semibold rounded-md border transition-all",
                          composerType === "DELIVERABLE_READY"
                            ? "bg-emerald-600 text-white border-emerald-500 shadow"
                            : "bg-slate-950 border-slate-800 text-muted-foreground hover:text-foreground"
                        )}
                      >
                        Deliverable
                      </button>
                      <button
                        type="button"
                        onClick={() => setComposerType("COMMENT")}
                        className={cn(
                          "h-8 px-2 text-[10px] font-semibold rounded-md border transition-all",
                          composerType === "COMMENT"
                            ? "bg-blue-600 text-white border-blue-500 shadow"
                            : "bg-slate-950 border-slate-800 text-muted-foreground hover:text-foreground"
                        )}
                      >
                        Discussion
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-[11px]">Message Content *</Label>
                    <textarea
                      rows={4}
                      placeholder="Write your update to the client, milestone explanation, or reply..."
                      value={composerMessage}
                      onChange={e => setComposerMessage(e.target.value)}
                      required
                      className="w-full rounded-md border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary resize-none"
                    />
                  </div>

                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full h-9 text-xs font-semibold bg-primary hover:bg-primary/90 text-primary-foreground flex items-center justify-center gap-1.5 shadow"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {isSubmitting ? "Delivering to Portal..." : "Send Message to Client"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────────────
          VIEW 2: LIVE CLIENT PORTAL SIMULATOR PREVIEW (IN-OS PREVIEW)
      ───────────────────────────────────────────────────────────────────────── */}
      {viewMode === "preview" && (
        <Card className="border-slate-800 bg-slate-950 shadow-2xl overflow-hidden animate-in fade-in duration-200">
          <CardHeader className="py-2.5 px-4 bg-slate-900/90 border-b border-slate-800 flex flex-row items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500/80 inline-block" />
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80 inline-block" />
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80 inline-block" />
              </div>
              <span className="text-[11px] font-mono text-muted-foreground">
                Client View: /share/{shareToken || "active-token"}
              </span>
            </div>

            <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 text-[10px] font-mono">
              ● Live Studio Synchronisation Active
            </Badge>
          </CardHeader>

          <CardContent className="p-0">
            <div
              className={cn(
                "mx-auto transition-all duration-300 overflow-y-auto max-h-[800px]",
                previewDevice === "mobile" ? "max-w-md border-x border-slate-800 shadow-2xl" : "w-full"
              )}
            >
              <ClientPortalWorkspaceClient
                token={shareToken || "preview-token"}
                project={{
                  id: projectId,
                  name: projectName,
                  service_type: "DIGITAL_DESIGN",
                  status: "IN_PROGRESS",
                  deadline: null,
                  quoted_price: 0,
                  client: {
                    id: expectedClientId,
                    name: clientName,
                    industry: "Client Partner",
                  },
                }}
                initialStages={stages}
                initialTasks={tasks}
                initialAssets={assets}
                initialContracts={contracts}
                initialReviews={reviews}
                expectedClientId={expectedClientId}
                expectedAccessCode={expectedAccessCode}
              />
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
