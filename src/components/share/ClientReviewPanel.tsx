"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { CheckCircle2, MessageSquare, AlertCircle, RefreshCw, Send, MapPin, Sparkles } from "lucide-react"
import { cn } from "@/lib/utils"

export interface ClientReview {
  id: string
  project_id: string
  share_token: string
  asset_id: string | null
  status: string
  comment: string
  coord_x: number | null
  coord_y: number | null
  reviewer_name: string
  created_at: string
}

interface ClientReviewPanelProps {
  projectId: string
  shareToken: string
  initialReviews: ClientReview[]
  isStudioView?: boolean
}

export function ClientReviewPanel({
  projectId,
  shareToken,
  initialReviews,
  isStudioView = false,
}: ClientReviewPanelProps) {
  const [reviews, setReviews] = useState<ClientReview[]>(initialReviews)
  const [reviewerName, setReviewerName] = useState("")
  const [comment, setComment] = useState("")
  const [decision, setDecision] = useState<"PENDING" | "APPROVED" | "NEEDS_REVISION" | "CHANGE_REQUEST">("PENDING")
  const [pinCoord, setPinCoord] = useState<{ x: number; y: number } | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [successMsg, setSuccessMsg] = useState("")
  const [errorMsg, setErrorMsg] = useState("")

  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100)
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 100)
    setPinCoord({ x, y })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!reviewerName.trim() || !comment.trim()) {
      setErrorMsg("Please enter your name and comments")
      return
    }

    setErrorMsg("")
    setIsSubmitting(true)

    try {
      const res = await fetch("/api/client-reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          shareToken,
          status: decision,
          comment: comment.trim(),
          reviewerName: reviewerName.trim(),
          coordX: pinCoord?.x ?? null,
          coordY: pinCoord?.y ?? null,
        }),
      })

      if (res.ok) {
        const saved = await res.json()
        setReviews([saved, ...reviews])
        setComment("")
        setPinCoord(null)
        setSuccessMsg("Feedback and review submitted successfully!")
        setTimeout(() => setSuccessMsg(""), 4000)
      } else {
        const err = await res.json()
        setErrorMsg(err.error || "Failed to submit review")
      }
    } catch (err) {
      setErrorMsg("Network error while submitting review")
    } finally {
      setIsSubmitting(false)
    }
  }

  const approvedCount = reviews.filter(r => r.status === "APPROVED").length
  const revisionCount = reviews.filter(r => r.status === "NEEDS_REVISION").length

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/50 pb-4">
        <div>
          <h2 className="text-lg font-bold flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-primary" />
            Visual Proofing & Feedback Hub
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Click on the canvas area to drop pinpoint review markers, request revisions, or submit milestone sign-offs.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {approvedCount > 0 && (
            <Badge variant="success" className="text-xs">
              <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
              {approvedCount} Sign-off{approvedCount > 1 ? "s" : ""}
            </Badge>
          )}
          {revisionCount > 0 && (
            <Badge variant="warning" className="text-xs">
              <AlertCircle className="h-3.5 w-3.5 mr-1" />
              {revisionCount} Revision Note{revisionCount > 1 ? "s" : ""}
            </Badge>
          )}
        </div>
      </div>

      {/* Proofing Interactive Canvas Area */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span className="font-medium flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-primary" />
            Interactive Deliverable Review Canvas
          </span>
          <span>{pinCoord ? `Marker placed at (${pinCoord.x}%, ${pinCoord.y}%)` : "Click anywhere on canvas to drop a note pin"}</span>
        </div>

        <div
          onClick={handleCanvasClick}
          className="relative w-full h-72 sm:h-96 rounded-xl border-2 border-dashed border-border/80 bg-gradient-to-br from-muted/30 via-background to-muted/20 flex items-center justify-center cursor-crosshair overflow-hidden group select-none shadow-inner"
        >
          {/* Subtle grid pattern */}
          <div className="absolute inset-0 bg-[radial-gradient(#888_1px,transparent_1px)] [background-size:16px_16px] opacity-20 pointer-events-none" />

          <div className="text-center p-6 text-muted-foreground pointer-events-none">
            <Sparkles className="h-8 w-8 text-primary/60 mx-auto mb-2" />
            <p className="font-semibold text-sm text-foreground/80">Deliverable Workspace & Mockup Frame</p>
            <p className="text-xs text-muted-foreground mt-1 max-w-sm">
              Click anywhere inside this canvas to drop a pinpoint marker and leave contextual feedback on specific coordinates.
            </p>
          </div>

          {/* Active unsaved pin */}
          {pinCoord && (
            <div
              className="absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center w-7 h-7 rounded-full bg-primary text-primary-foreground text-xs font-bold shadow-xl ring-4 ring-primary/30 animate-bounce"
              style={{ left: `${pinCoord.x}%`, top: `${pinCoord.y}%` }}
            >
              ★
            </div>
          )}

          {/* Existing review pins */}
          {reviews.map((r, idx) => {
            if (r.coord_x === null || r.coord_y === null) return null
            const isApproved = r.status === "APPROVED"
            const isRevision = r.status === "NEEDS_REVISION"

            return (
              <div
                key={r.id}
                title={`${r.reviewer_name}: "${r.comment}"`}
                className={cn(
                  "absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center w-6 h-6 rounded-full text-[10px] font-bold shadow-md cursor-pointer transition-transform hover:scale-125 z-10",
                  isApproved
                    ? "bg-emerald-600 text-white ring-2 ring-emerald-300/40"
                    : isRevision
                    ? "bg-amber-600 text-white ring-2 ring-amber-300/40"
                    : "bg-primary text-primary-foreground ring-2 ring-primary/30"
                )}
                style={{ left: `${r.coord_x}%`, top: `${r.coord_y}%` }}
              >
                #{reviews.length - idx}
              </div>
            )
          })}
        </div>
      </div>

      {/* Review Submission Form (Only if not studio view or if studio wants to reply) */}
      <div className="rounded-xl border border-border/60 bg-card/60 backdrop-blur-sm p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">
            {isStudioView ? "Add Studio Response / Note" : "Submit Your Review & Approval"}
          </h3>
          {pinCoord && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setPinCoord(null)}
              className="h-6 text-[11px] text-muted-foreground"
            >
              Clear Pin
            </Button>
          )}
        </div>

        {errorMsg && (
          <div className="p-2 text-xs bg-destructive/10 border border-destructive/20 text-destructive rounded-md">
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div className="p-2 text-xs bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-md flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {successMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-muted-foreground">Your Name / Title *</label>
              <Input
                placeholder="e.g. Rahul Sharma (Client Lead)"
                value={reviewerName}
                onChange={e => setReviewerName(e.target.value)}
                className="h-9 text-sm"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-muted-foreground">Decision / Action</label>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => setDecision("APPROVED")}
                  className={cn(
                    "h-9 px-2 text-xs font-semibold rounded-md border transition-all flex items-center justify-center gap-1",
                    decision === "APPROVED"
                      ? "bg-emerald-600 text-white border-emerald-500 shadow-sm"
                      : "border-border/60 hover:border-border text-muted-foreground"
                  )}
                >
                  <CheckCircle2 className="h-3 w-3" />
                  Approve
                </button>

                <button
                  type="button"
                  onClick={() => setDecision("NEEDS_REVISION")}
                  className={cn(
                    "h-9 px-2 text-xs font-semibold rounded-md border transition-all flex items-center justify-center gap-1",
                    decision === "NEEDS_REVISION"
                      ? "bg-amber-600 text-white border-amber-500 shadow-sm"
                      : "border-border/60 hover:border-border text-muted-foreground"
                  )}
                >
                  <AlertCircle className="h-3 w-3" />
                  Revisions
                </button>

                <button
                  type="button"
                  onClick={() => setDecision("CHANGE_REQUEST")}
                  className={cn(
                    "h-9 px-2 text-xs font-semibold rounded-md border transition-all flex items-center justify-center gap-1",
                    decision === "CHANGE_REQUEST"
                      ? "bg-blue-600 text-white border-blue-500 shadow-sm"
                      : "border-border/60 hover:border-border text-muted-foreground"
                  )}
                >
                  <RefreshCw className="h-3 w-3" />
                  Scope Add
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-muted-foreground">Feedback & Notes *</label>
            <textarea
              rows={3}
              placeholder="Describe your review feedback, changes required, or notes on the pinned coordinate..."
              value={comment}
              onChange={e => setComment(e.target.value)}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring resize-none"
              required
            />
          </div>

          <div className="flex justify-end">
            <Button type="submit" disabled={isSubmitting} className="flex items-center gap-1.5">
              <Send className="h-3.5 w-3.5" />
              {isSubmitting ? "Submitting..." : "Post Review Note"}
            </Button>
          </div>
        </form>
      </div>

      {/* Review History Stream */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
          Review & Approval History ({reviews.length})
        </h3>

        {reviews.length === 0 ? (
          <div className="py-8 text-center text-xs text-muted-foreground rounded-lg border border-border/40">
            No feedback recorded yet. Be the first to leave a review note above!
          </div>
        ) : (
          <div className="space-y-2.5">
            {reviews.map((r, idx) => {
              const isApproved = r.status === "APPROVED"
              const isRevision = r.status === "NEEDS_REVISION"
              const isChange = r.status === "CHANGE_REQUEST"

              return (
                <div
                  key={r.id}
                  className="p-3.5 rounded-lg border border-border/50 bg-card/40 space-y-1.5 transition-colors hover:border-border"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-xs text-foreground">
                        {r.reviewer_name}
                      </span>
                      <Badge
                        variant={isApproved ? "success" : isRevision ? "warning" : isChange ? "info" : "secondary"}
                        className="text-[10px] py-0 h-4"
                      >
                        {r.status.replace(/_/g, " ")}
                      </Badge>
                      {r.coord_x !== null && r.coord_y !== null && (
                        <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                          <MapPin className="h-2.5 w-2.5 text-primary" /> Pin #{reviews.length - idx}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-muted-foreground">
                      {new Date(r.created_at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                    </span>
                  </div>

                  <p className="text-xs text-foreground/90 leading-relaxed pl-1">
                    {r.comment}
                  </p>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
