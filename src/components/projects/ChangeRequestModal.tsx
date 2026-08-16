"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { GitPullRequest, XCircle, Plus, CheckCircle2, DollarSign, Clock, Calendar } from "lucide-react"
import { ChangeRequest } from "@/lib/operations_store"
import { formatINR } from "@/lib/pricing"

interface Props {
  projectId: string
  isOpen: boolean
  onClose: () => void
  onCreated: (cr: ChangeRequest) => void
}

export function ChangeRequestModal({ projectId, isOpen, onClose, onCreated }: Props) {
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [reason, setReason] = useState("")
  const [requestedBy, setRequestedBy] = useState("Client Stakeholder")
  const [additionalHours, setAdditionalHours] = useState(16)
  const [additionalCost, setAdditionalCost] = useState(32000)
  const [timelineImpactDays, setTimelineImpactDays] = useState(3)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState("")

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !description.trim()) {
      setError("Title and description are required")
      return
    }
    setError("")
    setIsSubmitting(true)

    try {
      const res = await fetch("/api/operations/change-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          project_id: projectId,
          title: title.trim(),
          description: description.trim(),
          reason: reason.trim() || "Client added functional requirements during review",
          requested_by: requestedBy.trim(),
          date: new Date().toISOString().split("T")[0],
          additional_hours: Number(additionalHours),
          additional_cost: Number(additionalCost),
          timeline_impact_days: Number(timelineImpactDays),
          status: "DRAFT",
        }),
      })

      if (res.ok) {
        const created = await res.json()
        onCreated(created)
        onClose()
      } else {
        const err = await res.json()
        setError(err.error || "Failed to create change request")
      }
    } catch {
      setError("Network error. Please try again.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in"
      onClick={onClose}
    >
      <div
        className="bg-slate-900 border border-slate-700 shadow-2xl rounded-2xl max-w-xl w-full p-6 space-y-4 text-foreground animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-2 border-b border-slate-800">
          <div>
            <h3 className="font-bold text-base text-foreground flex items-center gap-2">
              <GitPullRequest className="h-4 w-4 text-primary" /> Create Formal Change Request (CR)
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Quantify scope variance, additional commercial value, and schedule adjustments
            </p>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-slate-800 text-muted-foreground hover:text-foreground">
            <XCircle className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {error && (
            <div className="p-2.5 bg-destructive/10 border border-destructive/20 text-destructive rounded-md">
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="crTitle">Change Request Title *</Label>
            <Input
              id="crTitle"
              placeholder="e.g. Additional Tooling Optimization & IP67 Seal Analysis"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="h-9 text-xs"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="crDesc">Detailed Scope Description *</Label>
            <textarea
              id="crDesc"
              rows={3}
              placeholder="Describe deliverables, screens, CAD models, or technical revisions being added..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="crHours" className="flex items-center gap-1">
                <Clock className="h-3 w-3 text-muted-foreground" /> Addl. Hours
              </Label>
              <Input
                id="crHours"
                type="number"
                min={1}
                value={additionalHours}
                onChange={(e) => setAdditionalHours(Number(e.target.value))}
                required
                className="h-9 text-xs font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="crCost" className="flex items-center gap-1">
                <DollarSign className="h-3 w-3 text-muted-foreground" /> Addl. Cost (₹)
              </Label>
              <Input
                id="crCost"
                type="number"
                min={0}
                value={additionalCost}
                onChange={(e) => setAdditionalCost(Number(e.target.value))}
                required
                className="h-9 text-xs font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="crDays" className="flex items-center gap-1">
                <Calendar className="h-3 w-3 text-muted-foreground" /> Days Impact
              </Label>
              <Input
                id="crDays"
                type="number"
                min={0}
                value={timelineImpactDays}
                onChange={(e) => setTimelineImpactDays(Number(e.target.value))}
                required
                className="h-9 text-xs font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="crRequestedBy">Requested By</Label>
              <Input
                id="crRequestedBy"
                placeholder="e.g. Dr. Siddharth Varma (Client)"
                value={requestedBy}
                onChange={(e) => setRequestedBy(e.target.value)}
                className="h-9 text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="crReason">Commercial Justification</Label>
              <Input
                id="crReason"
                placeholder="e.g. Scope expansion beyond SOW agreement"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="h-9 text-xs"
              />
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1 text-muted-foreground">
            <div className="flex justify-between">
              <span>Commercial Value Impact:</span>
              <span className="font-mono font-bold text-primary">+{formatINR(additionalCost)}</span>
            </div>
            <div className="flex justify-between">
              <span>Studio Timeline Impact:</span>
              <span className="font-mono font-bold text-foreground">+{timelineImpactDays} calendar days</span>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
            <Button type="button" variant="ghost" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isSubmitting}
              className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold flex items-center gap-1.5"
            >
              <GitPullRequest className="h-3.5 w-3.5" />
              {isSubmitting ? "Drafting..." : "Draft Change Request"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
