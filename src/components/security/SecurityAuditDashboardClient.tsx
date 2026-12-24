"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Shield,
  ShieldCheck,
  AlertTriangle,
  Users,
  Search,
  RefreshCw,
  Lock,
  Eye,
  KeyRound,
  FileCheck,
  Server,
  Activity,
  CheckCircle2,
  XCircle,
} from "lucide-react"
import { cn } from "@/lib/utils"

export interface AuditLogItem {
  id: string
  user_id: string
  user_email: string | null
  action: string
  resource_type: string
  resource_id: string | null
  ip_address: string | null
  user_agent: string | null
  status: string
  details_json: any
  created_at: string
}

interface SecurityAuditDashboardClientProps {
  initialLogs: AuditLogItem[]
  role: string
  userEmail: string
  totalUsers: number
}

export function SecurityAuditDashboardClient({
  initialLogs,
  role,
  userEmail,
  totalUsers,
}: SecurityAuditDashboardClientProps) {
  const [logs, setLogs] = useState<AuditLogItem[]>(initialLogs)
  const [loading, setLoading] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const [actionFilter, setActionFilter] = useState("ALL")
  const [statusFilter, setStatusFilter] = useState("ALL")
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null)

  const [prevInitialLogs, setPrevInitialLogs] = useState(initialLogs)
  if (prevInitialLogs !== initialLogs) {
    setPrevInitialLogs(initialLogs)
    setLogs(initialLogs)
  }

  const fetchLogs = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (actionFilter !== "ALL") params.append("action", actionFilter)
      if (statusFilter !== "ALL") params.append("status", statusFilter)

      const res = await fetch(`/api/audit-logs?${params.toString()}`)
      if (res.ok) {
        const data = await res.json()
        setLogs(Array.isArray(data) ? data : [])
      }
    } catch (err) {
      console.error("Failed to fetch audit logs", err)
    } finally {
      setLoading(false)
    }
  }

  // Filter logs by search term
  const filteredLogs = logs.filter(log => {
    const term = searchTerm.toLowerCase()
    const matchesSearch =
      log.action.toLowerCase().includes(term) ||
      (log.user_email && log.user_email.toLowerCase().includes(term)) ||
      log.resource_type.toLowerCase().includes(term) ||
      (log.ip_address && log.ip_address.includes(term)) ||
      (log.resource_id && log.resource_id.includes(term))

    const matchesAction = actionFilter === "ALL" || log.action === actionFilter
    const matchesStatus = statusFilter === "ALL" || log.status === statusFilter

    return matchesSearch && matchesAction && matchesStatus
  })

  // KPI calculations
  const totalEvents = logs.length
  const securityAlerts = logs.filter(l => ["SECURITY_ALERT", "WARNING", "FAILED"].includes(l.status)).length
  const publicAccessEvents = logs.filter(l => l.action.includes("SHARE") || l.action.includes("PUBLIC") || l.action.includes("FEEDBACK")).length

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "SUCCESS":
        return <Badge variant="success" className="text-[10px]">SUCCESS</Badge>
      case "SECURITY_ALERT":
        return <Badge variant="destructive" className="text-[10px]">ALERT</Badge>
      case "WARNING":
        return <Badge variant="warning" className="text-[10px]">WARNING</Badge>
      default:
        return <Badge variant="secondary" className="text-[10px]">{status}</Badge>
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Shield className="h-6 w-6 text-primary" />
            Security & System Audit Log
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Real-time access logging, user session audit trails, and role-based security monitoring
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchLogs}
            disabled={loading}
            className="flex items-center gap-1.5"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
            Refresh Logs
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="glass border-border/40">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground font-medium flex items-center justify-between">
              Total Logged Events
              <Activity className="h-4 w-4 text-primary" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono text-foreground">{totalEvents}</div>
          </CardContent>
        </Card>

        <Card className="glass border-border/40">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground font-medium flex items-center justify-between">
              Registered Studio Users
              <Users className="h-4 w-4 text-[hsl(217_91%_60%)]" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono text-[hsl(217_91%_60%)]">{totalUsers}</div>
          </CardContent>
        </Card>

        <Card className="glass border-border/40">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground font-medium flex items-center justify-between">
              Security Alerts / Anomalies
              <AlertTriangle className="h-4 w-4 text-destructive" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className={cn("text-2xl font-bold font-mono", securityAlerts > 0 ? "text-destructive" : "text-[hsl(142_71%_45%)]")}>
              {securityAlerts}
            </div>
          </CardContent>
        </Card>

        <Card className="glass border-border/40">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground font-medium flex items-center justify-between">
              Public Portal Accesses
              <Eye className="h-4 w-4 text-[hsl(38_92%_50%)]" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono text-[hsl(38_92%_50%)]">{publicAccessEvents}</div>
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs */}
      <Tabs defaultValue="audit_stream" className="space-y-4">
        <TabsList>
          <TabsTrigger value="audit_stream" className="flex items-center gap-1.5">
            <Activity className="h-4 w-4" />
            System Audit Stream
          </TabsTrigger>
          <TabsTrigger value="rbac_matrix" className="flex items-center gap-1.5">
            <Lock className="h-4 w-4" />
            RBAC Permission Matrix
          </TabsTrigger>
          <TabsTrigger value="compliance" className="flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4" />
            Security & Compliance Posture
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: System Audit Stream */}
        <TabsContent value="audit_stream" className="space-y-4">
          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search action, email, IP or resource..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="pl-9 h-9 text-xs"
              />
            </div>

            <div className="flex gap-2">
              <select
                value={actionFilter}
                onChange={e => setActionFilter(e.target.value)}
                className="h-9 rounded-md border border-input bg-background px-3 py-1 text-xs shadow-sm focus:outline-none"
              >
                <option value="ALL">All Actions</option>
                <option value="USER_LOGIN">User Login</option>
                <option value="PROJECT_CREATED">Project Created</option>
                <option value="INVOICE_GENERATED">Invoice Generated</option>
                <option value="CONTRACT_SIGNED">Contract Signed</option>
                <option value="PURCHASE_ORDER_ISSUED">PO Issued</option>
                <option value="ATTENDANCE_CHECK_IN">Attendance Check In</option>
                <option value="SECURITY_ANOMALY">Security Anomaly</option>
              </select>

              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className="h-9 rounded-md border border-input bg-background px-3 py-1 text-xs shadow-sm focus:outline-none"
              >
                <option value="ALL">All Statuses</option>
                <option value="SUCCESS">Success</option>
                <option value="WARNING">Warning</option>
                <option value="SECURITY_ALERT">Security Alert</option>
              </select>
            </div>
          </div>

          {/* Audit Logs Table */}
          <Card>
            <CardContent className="p-0">
              {filteredLogs.length === 0 ? (
                <div className="py-12 text-center text-sm text-muted-foreground">
                  <ShieldCheck className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  No audit logs matching current filter criteria.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border/50 bg-muted/20">
                        <th className="text-left px-4 py-2.5 font-medium text-muted-foreground text-xs">Timestamp</th>
                        <th className="text-left px-4 py-2.5 font-medium text-muted-foreground text-xs">User / Email</th>
                        <th className="text-left px-4 py-2.5 font-medium text-muted-foreground text-xs">Action</th>
                        <th className="text-left px-4 py-2.5 font-medium text-muted-foreground text-xs">Resource</th>
                        <th className="text-left px-4 py-2.5 font-medium text-muted-foreground text-xs">IP Address</th>
                        <th className="text-left px-4 py-2.5 font-medium text-muted-foreground text-xs">Status</th>
                        <th className="text-right px-4 py-2.5 font-medium text-muted-foreground text-xs">Payload</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/30 font-mono text-xs">
                      {filteredLogs.map(log => {
                        const isExpanded = expandedLogId === log.id

                        return (
                          <tr key={log.id} className="hover:bg-muted/10 transition-colors">
                            <td className="px-4 py-3 text-muted-foreground">
                              {new Date(log.created_at).toLocaleString([], {
                                dateStyle: "short",
                                timeStyle: "medium",
                              })}
                            </td>
                            <td className="px-4 py-3 font-sans font-medium text-foreground">
                              {log.user_email || log.user_id.slice(0, 8)}
                            </td>
                            <td className="px-4 py-3 text-primary font-semibold">
                              {log.action}
                            </td>
                            <td className="px-4 py-3 text-muted-foreground">
                              {log.resource_type}
                              {log.resource_id && (
                                <span className="block text-[10px] opacity-70">
                                  ID: {log.resource_id.slice(0, 8)}...
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-muted-foreground">
                              {log.ip_address || "127.0.0.1"}
                            </td>
                            <td className="px-4 py-3 font-sans">
                              {getStatusBadge(log.status)}
                            </td>
                            <td className="px-4 py-3 text-right font-sans">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => setExpandedLogId(isExpanded ? null : log.id)}
                                className="h-6 text-[11px] px-2 text-muted-foreground hover:text-foreground"
                              >
                                {isExpanded ? "Hide" : "View"}
                              </Button>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 2: RBAC Matrix */}
        <TabsContent value="rbac_matrix" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Role-Based Access Control (RBAC) Matrix</CardTitle>
              <CardDescription>
                Enforced server-side via Supabase Row Level Security (RLS) and Next.js route handlers
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-border/50 bg-muted/20 text-left">
                      <th className="px-4 py-3 font-semibold text-muted-foreground">Module / Feature</th>
                      <th className="px-4 py-3 font-semibold text-primary">DIRECTOR</th>
                      <th className="px-4 py-3 font-semibold text-[hsl(217_91%_60%)]">PM (Project Manager)</th>
                      <th className="px-4 py-3 font-semibold text-[hsl(142_71%_45%)]">DESIGNER</th>
                      <th className="px-4 py-3 font-semibold text-[hsl(38_92%_50%)]">ENGINEER</th>
                      <th className="px-4 py-3 font-semibold text-muted-foreground">CLIENT (Share Link)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/30">
                    {[
                      { module: "Project Financials & Margins", dir: "Full Edit", pm: "View Only", des: "No Access", eng: "No Access", client: "No Access" },
                      { module: "Global Rate Cards & Multi-Currency", dir: "Full Edit", pm: "View Only", des: "No Access", eng: "No Access", client: "No Access" },
                      { module: "Project Creation & Stage Setup", dir: "Full Edit", pm: "Full Edit", des: "No Access", eng: "No Access", client: "No Access" },
                      { module: "Task & Microtask Progression", dir: "Full Access", pm: "Full Access", des: "Update & Complete", eng: "Update & Complete", client: "View Only" },
                      { module: "Time Tracking (Stopwatch)", dir: "Log & View All", pm: "Log & View All", des: "Log Own Time", eng: "Log Own Time", client: "No Access" },
                      { module: "Vendor POs & Procurement", dir: "Approve & Issue", pm: "Draft & Issue", des: "View Linked", eng: "View Linked", client: "No Access" },
                      { module: "SOW Contracts & E-Signatures", dir: "Draft & Execute", pm: "Draft & Send", des: "View Only", eng: "View Only", client: "E-Sign Portal" },
                      { module: "Attendance & Leave Approvals", dir: "Approve Any", pm: "Approve Team", des: "Request & Check In", eng: "Request & Check In", client: "No Access" },
                      { module: "Visual Proofing & Feedback", dir: "Respond & Resolve", pm: "Respond & Resolve", des: "View Pins", eng: "View Pins", client: "Add Pins & Sign-off" },
                      { module: "System Audit & Security Logs", dir: "Full Audit View", pm: "Full Audit View", des: "No Access", eng: "No Access", client: "No Access" },
                    ].map((row, idx) => (
                      <tr key={idx} className="hover:bg-muted/10">
                        <td className="px-4 py-3 font-medium text-foreground">{row.module}</td>
                        <td className="px-4 py-3 text-emerald-400 font-semibold">{row.dir}</td>
                        <td className="px-4 py-3 text-blue-400 font-semibold">{row.pm}</td>
                        <td className="px-4 py-3 text-muted-foreground">{row.des}</td>
                        <td className="px-4 py-3 text-muted-foreground">{row.eng}</td>
                        <td className="px-4 py-3 text-muted-foreground">{row.client}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 3: Security Compliance Posture */}
        <TabsContent value="compliance" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="glass border-border/50">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-400" />
                  Database & Row Level Security (RLS)
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5 text-xs text-muted-foreground">
                <div className="flex items-center justify-between p-2 rounded bg-muted/30 border border-border/40">
                  <span>PostgreSQL Table RLS</span>
                  <Badge variant="success" className="text-[10px]">ENABLED (100%)</Badge>
                </div>
                <div className="flex items-center justify-between p-2 rounded bg-muted/30 border border-border/40">
                  <span>Public Client Tokens</span>
                  <Badge variant="success" className="text-[10px]">UUID-v4 Non-Enumerable</Badge>
                </div>
                <div className="flex items-center justify-between p-2 rounded bg-muted/30 border border-border/40">
                  <span>Digital Contract Signatures</span>
                  <Badge variant="success" className="text-[10px]">SHA-256 Audit Trail</Badge>
                </div>
              </CardContent>
            </Card>

            <Card className="glass border-border/50">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <KeyRound className="h-4 w-4 text-primary" />
                  Session & Authentication Security
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5 text-xs text-muted-foreground">
                <div className="flex items-center justify-between p-2 rounded bg-muted/30 border border-border/40">
                  <span>Auth Cookie Storage</span>
                  <Badge variant="success" className="text-[10px]">HttpOnly / SameSite=Lax</Badge>
                </div>
                <div className="flex items-center justify-between p-2 rounded bg-muted/30 border border-border/40">
                  <span>API Route Guards</span>
                  <Badge variant="success" className="text-[10px]">Server-Side Verified</Badge>
                </div>
                <div className="flex items-center justify-between p-2 rounded bg-muted/30 border border-border/40">
                  <span>Financial Privacy Firewall</span>
                  <Badge variant="success" className="text-[10px]">Client Stripped</Badge>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
