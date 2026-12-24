"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Activity,
  CheckCircle2,
  Clock,
  DollarSign,
  AlertTriangle,
  FileText,
  MessageSquare,
  Sparkles,
  GitPullRequest,
  ShieldAlert,
  ArrowRight,
  Filter,
} from "lucide-react"
import { cn } from "@/lib/utils"

export interface TimelineEvent {
  id: string
  timestamp: string
  category: "TASK" | "MILESTONE" | "FINANCE" | "SCOPE" | "RISK" | "DECISION" | "CLIENT"
  title: string
  description?: string
  actor: string
  actionHref?: string
  badgeVariant?: "default" | "secondary" | "success" | "warning" | "destructive" | "orange"
}

interface Props {
  projectId: string
  tasks?: any[]
  invoices?: any[]
  reviews?: any[]
  changeRequests?: any[]
  risks?: any[]
  decisions?: any[]
}

export function ProjectActivityTimeline({
  projectId,
  tasks = [],
  invoices = [],
  reviews = [],
  changeRequests = [],
  risks = [],
  decisions = [],
}: Props) {
  const [filterCategory, setFilterCategory] = useState<string>("ALL")

  // Generate unified chronological event stream from existing relational data
  const events: TimelineEvent[] = []

  // 1. Task completions & in-progress
  tasks.forEach((t) => {
    if (t.status === "DONE") {
      events.push({
        id: `evt-task-done-${t.id}`,
        timestamp: t.updated_at || t.created_at || new Date().toISOString(),
        category: "TASK",
        title: `Task Completed: ${t.name}`,
        description: `Logged ${t.actual_hours || t.logged_hours || 0}h (estimated: ${t.estimated_hours || 0}h)`,
        actor: t.assigned_to || "Studio Member",
        badgeVariant: "success",
      })
    } else if (t.status === "IN_PROGRESS") {
      events.push({
        id: `evt-task-prog-${t.id}`,
        timestamp: t.updated_at || t.created_at || new Date().toISOString(),
        category: "TASK",
        title: `Task Started: ${t.name}`,
        description: `Assigned to ${t.assigned_to || "Team"}`,
        actor: t.assigned_to || "Studio Member",
        badgeVariant: "secondary",
      })
    }
  })

  // 2. Invoices
  invoices.forEach((inv) => {
    if (inv.status === "PAID") {
      events.push({
        id: `evt-inv-paid-${inv.id}`,
        timestamp: inv.paid_date || inv.updated_at || inv.created_at || new Date().toISOString(),
        category: "FINANCE",
        title: `Milestone Payment Received: ₹${Number(inv.total_amount || inv.amount).toLocaleString("en-IN")}`,
        description: `Milestone: ${inv.milestone_name} (${inv.invoice_number})`,
        actor: "Client Treasury",
        badgeVariant: "success",
      })
    } else if (inv.status === "INVOICE_SENT") {
      events.push({
        id: `evt-inv-sent-${inv.id}`,
        timestamp: inv.created_at || new Date().toISOString(),
        category: "FINANCE",
        title: `Invoice Issued: ${inv.invoice_number} (₹${Number(inv.total_amount || inv.amount).toLocaleString("en-IN")})`,
        description: `Milestone: ${inv.milestone_name} · Due: ${inv.due_date || "Net 15"}`,
        actor: "Finance Ops",
        badgeVariant: "warning",
      })
    }
  })

  // 3. Client Reviews & Feedback
  reviews.forEach((rev) => {
    events.push({
      id: `evt-rev-${rev.id}`,
      timestamp: rev.created_at || new Date().toISOString(),
      category: "CLIENT",
      title: rev.status === "APPROVED" ? `Client Approved Milestone: ${rev.milestone_name}` : `Client Requested Revisions on ${rev.milestone_name}`,
      description: rev.feedback ? `"${rev.feedback}"` : "Official milestone review submitted on Client Portal",
      actor: "Client Stakeholder",
      badgeVariant: rev.status === "APPROVED" ? "success" : "orange",
    })
  })

  // 4. Change Requests
  changeRequests.forEach((cr) => {
    events.push({
      id: `evt-cr-${cr.id}`,
      timestamp: cr.created_at || new Date().toISOString(),
      category: "SCOPE",
      title: `Change Request ${cr.request_id}: ${cr.title} (${cr.status})`,
      description: `+${cr.additional_hours}h · +₹${Number(cr.additional_cost || 0).toLocaleString("en-IN")} · ${cr.reason}`,
      actor: cr.requested_by || "PM",
      badgeVariant: cr.status === "APPROVED" ? "success" : "warning",
    })
  })

  // 5. Risks
  risks.forEach((r) => {
    events.push({
      id: `evt-risk-${r.id}`,
      timestamp: r.created_at || new Date().toISOString(),
      category: "RISK",
      title: `Project Risk Logged: ${r.title} (${r.severity} Severity)`,
      description: `Mitigation: ${r.mitigation}`,
      actor: r.owner || "PM",
      badgeVariant: r.severity === "HIGH" || r.severity === "CRITICAL" ? "destructive" : "warning",
    })
  })

  // 6. Decisions
  decisions.forEach((d) => {
    events.push({
      id: `evt-dec-${d.id}`,
      timestamp: d.decision_date ? `${d.decision_date}T12:00:00Z` : d.created_at || new Date().toISOString(),
      category: "DECISION",
      title: `Architecture Decision: ${d.title}`,
      description: `Impact: ${d.impact} · Participants: ${(d.participants || []).join(", ")}`,
      actor: d.decision_owner || "Director",
      badgeVariant: "secondary",
    })
  })

  // Sort newest first
  events.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())

  const filteredEvents = filterCategory === "ALL" ? events : events.filter((e) => e.category === filterCategory)

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "TASK":
        return <CheckCircle2 className="h-4 w-4 text-emerald-400" />
      case "MILESTONE":
        return <Sparkles className="h-4 w-4 text-primary" />
      case "FINANCE":
        return <DollarSign className="h-4 w-4 text-blue-400" />
      case "SCOPE":
        return <GitPullRequest className="h-4 w-4 text-purple-400" />
      case "RISK":
        return <ShieldAlert className="h-4 w-4 text-red-400" />
      case "DECISION":
        return <FileText className="h-4 w-4 text-amber-400" />
      case "CLIENT":
        return <MessageSquare className="h-4 w-4 text-emerald-400" />
      default:
        return <Activity className="h-4 w-4 text-primary" />
    }
  }

  return (
    <Card className="border-slate-800 bg-slate-900/60 shadow-lg">
      <CardHeader className="py-3 px-4 border-b border-slate-800 bg-slate-950/60 flex flex-row items-center justify-between space-y-0 rounded-t-xl">
        <CardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
          <Activity className="h-4 w-4 text-primary" /> Project Activity Timeline
        </CardTitle>
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {["ALL", "TASK", "FINANCE", "SCOPE", "CLIENT", "RISK", "DECISION"].map((cat) => (
            <button
              key={cat}
              onClick={() => setFilterCategory(cat)}
              className={cn(
                "px-2 py-0.5 rounded-lg text-[10px] font-bold font-mono transition-colors",
                filterCategory === cat
                  ? "bg-primary text-primary-foreground"
                  : "bg-slate-800 text-muted-foreground hover:text-foreground"
              )}
            >
              {cat}
            </button>
          ))}
        </div>
      </CardHeader>
      <CardContent className="p-4">
        {filteredEvents.length === 0 ? (
          <div className="py-8 text-center text-xs text-muted-foreground">
            No activity recorded yet for this filter.
          </div>
        ) : (
          <div className="relative pl-6 space-y-4 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-800">
            {filteredEvents.map((evt) => (
              <div key={evt.id} className="relative group">
                <div className="absolute -left-6 top-0.5 w-5 h-5 rounded-full bg-slate-950 border border-slate-700 flex items-center justify-center shrink-0">
                  {getCategoryIcon(evt.category)}
                </div>
                <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 hover:border-slate-700 transition-colors space-y-1">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs font-bold text-foreground">{evt.title}</span>
                    <span className="text-[10px] font-mono text-muted-foreground">
                      {new Date(evt.timestamp).toLocaleDateString([], {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  {evt.description && (
                    <p className="text-[11px] text-muted-foreground leading-relaxed">{evt.description}</p>
                  )}
                  <div className="flex items-center gap-2 pt-0.5">
                    <span className="text-[10px] text-primary/80 font-mono">By: {evt.actor}</span>
                    <Badge variant="outline" className="text-[9px] px-1.5 py-0 border-slate-800 text-muted-foreground">
                      {evt.category}
                    </Badge>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
