"use client"

import { useState, useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { formatINR } from "@/lib/pricing"
import { cn } from "@/lib/utils"
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, LineChart, Line, CartesianGrid,
} from "recharts"
import {
  TrendingUp, TrendingDown, Users, Clock, Target,
  AlertTriangle, DollarSign, BarChart2, Zap, Award,
} from "lucide-react"

// ── Types ─────────────────────────────────────────────────────
interface Project  { id: string; name: string; service_type: string; status: string; quoted_price: number; floor_price: number; start_date: string|null; end_date: string|null; direct_labour_cost: number; created_at: string }
interface Invoice  { id: string; project_id: string; amount: number; total_amount: number; status: string; due_date: string|null; paid_date: string|null; created_at: string }
interface Timelog  { user_id: string; project_id: string; hours_logged: number; is_billable: boolean; date: string }
interface Task     { id: string; project_id: string; status: string; estimated_hours: number }
interface Member   { id: string; name: string; role: string }
interface Rate     { role_name: string; hourly_rate: number }

interface Props {
  projects: Project[]; invoices: Invoice[]; timelogs: Timelog[]
  tasks: Task[]; members: Member[]; globalRates: Rate[]
}

// ── Colour palette ────────────────────────────────────────────
const CHART_COLORS = ["hsl(24 100% 55%)", "hsl(217 91% 60%)", "hsl(142 71% 45%)", "hsl(280 65% 60%)", "hsl(38 92% 50%)", "hsl(0 84% 60%)"]

const TIME_FILTERS = [
  { label: "This Month",   key: "month"   },
  { label: "This Quarter", key: "quarter" },
  { label: "This Year",    key: "year"    },
  { label: "All Time",     key: "all"     },
]

function filterByPeriod<T extends { created_at?: string; date?: string; paid_date?: string | null }>(items: T[], period: string, dateField: keyof T = "created_at" as keyof T): T[] {
  const now = new Date()
  const getDate = (item: T) => {
    const raw = item[dateField] as string | null | undefined
    return raw ? new Date(raw) : null
  }
  return items.filter(item => {
    const d = getDate(item)
    if (!d) return false
    switch (period) {
      case "month":   return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()
      case "quarter": {
        const q = Math.floor(now.getMonth() / 3)
        return d.getFullYear() === now.getFullYear() && Math.floor(d.getMonth() / 3) === q
      }
      case "year":    return d.getFullYear() === now.getFullYear()
      default:        return true
    }
  })
}

// ── KPI Card ─────────────────────────────────────────────────
function KPICard({ icon: Icon, label, value, sub, trend, color }: {
  icon: React.ElementType; label: string; value: string; sub?: string; trend?: "up"|"down"|null; color?: string
}) {
  return (
    <Card className="glass border-border/40 hover:border-primary/30 transition-all group">
      <CardContent className="p-4">
        <div className="flex items-start justify-between mb-2">
          <div className={cn("p-2 rounded-lg bg-muted/50 group-hover:bg-primary/10 transition-colors", color)}>
            <Icon className="h-4 w-4 text-primary" />
          </div>
          {trend === "up"   && <TrendingUp   className="h-3.5 w-3.5 text-[hsl(142_71%_45%)]" />}
          {trend === "down" && <TrendingDown  className="h-3.5 w-3.5 text-[hsl(0_84%_60%)]" />}
        </div>
        <p className="text-2xl font-mono font-bold leading-tight">{value}</p>
        <p className="text-xs font-medium text-foreground/80 mt-0.5">{label}</p>
        {sub && <p className="text-[11px] text-muted-foreground mt-0.5">{sub}</p>}
      </CardContent>
    </Card>
  )
}

// ── Custom tooltip ─────────────────────────────────────────────
const ChartTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-card border border-border/50 rounded-lg shadow-xl px-3 py-2 text-xs">
      <p className="font-semibold mb-1">{label}</p>
      {payload.map((p: any) => (
        <p key={p.name} style={{ color: p.color }}>{p.name}: {typeof p.value === "number" && p.value > 1000 ? formatINR(p.value) : p.value}</p>
      ))}
    </div>
  )
}

export function IntelligenceClient({ projects, invoices, timelogs, tasks, members, globalRates }: Props) {
  const [period, setPeriod] = useState("year")

  // ── Filtered slices ────────────────────────────────────────
  const filteredProjects = useMemo(() => filterByPeriod(projects, period), [projects, period])
  const filteredInvoices = useMemo(() => filterByPeriod(invoices, period, "created_at" as any), [invoices, period])
  const filteredLogs     = useMemo(() => filterByPeriod(timelogs, period, "date" as any), [timelogs, period])

  // ── KPI 1: Pipeline Revenue ────────────────────────────────
  const pipelineRevenue = filteredProjects
    .filter(p => p.status !== "DELIVERED")
    .reduce((s, p) => s + Number(p.quoted_price), 0)

  // ── KPI 2: Won Revenue (paid invoices) ─────────────────────
  const wonRevenue = filteredInvoices
    .filter(i => i.status === "PAID")
    .reduce((s, i) => s + Number(i.total_amount), 0)

  // ── KPI 3: Avg Project Value ───────────────────────────────
  const avgProjectValue = filteredProjects.length
    ? filteredProjects.reduce((s, p) => s + Number(p.quoted_price), 0) / filteredProjects.length
    : 0

  // ── KPI 4: Team Utilisation ───────────────────────────────
  const MONTHLY_CAP = 160
  const totalCapacity = members.length * MONTHLY_CAP
  const totalLogged   = filteredLogs.reduce((s, t) => s + Number(t.hours_logged), 0)
  const utilisation   = totalCapacity > 0 ? Math.round((totalLogged / (totalCapacity * (period === "month" ? 1 : period === "quarter" ? 3 : 12))) * 100) : 0

  // ── KPI 5: Efficiency Score ────────────────────────────────
  const billableHours    = filteredLogs.filter(t => t.is_billable).reduce((s, t) => s + Number(t.hours_logged), 0)
  const efficiencyScore  = totalLogged > 0 ? Math.round((billableHours / totalLogged) * 100) : 0

  // ── KPI 6: Over-Budget Projects ───────────────────────────
  const overBudgetProjects = projects.filter(p => {
    const projectTasks = tasks.filter(t => t.project_id === p.id)
    const estHrs  = projectTasks.reduce((s, t) => s + Number(t.estimated_hours), 0)
    const logHrs  = timelogs.filter(t => t.project_id === p.id).reduce((s, t) => s + Number(t.hours_logged), 0)
    return estHrs > 0 && (logHrs - estHrs) / estHrs > 0.2
  })

  // ── KPI 7: Active Projects ─────────────────────────────────
  const activeProjects = projects.filter(p => !["DELIVERED", "DRAFT"].includes(p.status)).length

  // ── KPI 8: Total Outstanding ───────────────────────────────
  const outstanding = invoices
    .filter(i => i.status !== "PAID")
    .reduce((s, i) => s + Number(i.total_amount), 0)

  // ── KPI 9: Overdue Invoices ────────────────────────────────
  const overdueCount = invoices.filter(i => {
    if (i.status === "PAID") return false
    return i.due_date && new Date(i.due_date) < new Date()
  }).length

  // ── KPI 10: Completion Rate ────────────────────────────────
  const doneTasks  = tasks.filter(t => t.status === "DONE").length
  const totalTasks = tasks.length
  const completionRate = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0

  // ── Chart 1: Revenue by Discipline (Bar) ──────────────────
  const revenueByDiscipline = useMemo(() => {
    const map: Record<string, number> = {}
    filteredProjects.forEach(p => {
      const key = String(p.service_type).replace(/_/g, " ")
      map[key] = (map[key] ?? 0) + Number(p.quoted_price)
    })
    return Object.entries(map).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value)
  }, [filteredProjects])

  // ── Chart 2: Pipeline Stage Mix (Pie) ─────────────────────
  const stageMix = useMemo(() => {
    const map: Record<string, number> = {}
    projects.filter(p => p.status !== "DELIVERED").forEach(p => {
      map[p.status] = (map[p.status] ?? 0) + 1
    })
    return Object.entries(map).map(([name, value]) => ({ name: name.replace(/_/g, " "), value }))
  }, [projects])

  // ── Chart 3: Monthly Revenue Trend (Line) ─────────────────
  const monthlyRevenue = useMemo(() => {
    const map: Record<string, number> = {}
    invoices.filter(i => i.status === "PAID" && i.paid_date).forEach(i => {
      const key = new Date(i.paid_date!).toLocaleDateString("en-IN", { month: "short", year: "2-digit" })
      map[key] = (map[key] ?? 0) + Number(i.total_amount)
    })
    return Object.entries(map).slice(-12).map(([month, revenue]) => ({ month, revenue }))
  }, [invoices])

  // ── Chart 4: Team utilisation per member (Bar) ─────────────
  const memberUtilisation = useMemo(() => {
    return members.map(m => {
      const logged = filteredLogs.filter(t => t.user_id === m.id).reduce((s, t) => s + Number(t.hours_logged), 0)
      const cap    = period === "month" ? MONTHLY_CAP : period === "quarter" ? MONTHLY_CAP * 3 : MONTHLY_CAP * 12
      return { name: m.name.split(" ")[0], logged, pct: Math.min(Math.round((logged / cap) * 100), 100) }
    }).sort((a, b) => b.pct - a.pct)
  }, [members, filteredLogs, period])

  // ── Chart 5: Over-budget project table ────────────────────
  const overBudgetData = overBudgetProjects.map(p => {
    const projectTasks = tasks.filter(t => t.project_id === p.id)
    const estHrs  = projectTasks.reduce((s, t) => s + Number(t.estimated_hours), 0)
    const logHrs  = timelogs.filter(t => t.project_id === p.id).reduce((s, t) => s + Number(t.hours_logged), 0)
    const overage = estHrs > 0 ? Math.round(((logHrs - estHrs) / estHrs) * 100) : 0
    return { name: p.name, estHrs, logHrs, overage }
  }).sort((a, b) => b.overage - a.overage)

  return (
    <div className="space-y-6">
      {/* Time filter */}
      <div className="flex gap-2">
        {TIME_FILTERS.map(f => (
          <button key={f.key} onClick={() => setPeriod(f.key)}
            className={cn("text-xs px-3 py-1.5 rounded-full border transition-all",
              period === f.key
                ? "bg-primary text-primary-foreground border-primary shadow-sm"
                : "border-border/50 text-muted-foreground hover:border-primary/50 hover:text-foreground")}>
            {f.label}
          </button>
        ))}
      </div>

      {/* ── 10 KPI Cards ── */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
        <KPICard icon={TrendingUp}    label="Pipeline Revenue"    value={formatINR(pipelineRevenue)}    sub="Active projects" trend="up" />
        <KPICard icon={DollarSign}    label="Won Revenue"         value={formatINR(wonRevenue)}         sub="Paid invoices" trend="up" />
        <KPICard icon={BarChart2}     label="Avg Project Value"   value={formatINR(avgProjectValue)}    sub={`${filteredProjects.length} projects`} />
        <KPICard icon={Users}         label="Team Utilisation"    value={`${utilisation}%`}             sub={`${totalLogged.toFixed(0)}h logged`} trend={utilisation > 70 ? "up" : "down"} />
        <KPICard icon={Zap}           label="Efficiency Score"    value={`${efficiencyScore}%`}         sub={`${billableHours.toFixed(0)}h billable`} />
        <KPICard icon={Target}        label="Active Projects"     value={String(activeProjects)}        sub="In pipeline" />
        <KPICard icon={AlertTriangle} label="Over-Budget"         value={String(overBudgetProjects.length)} sub=">20% over estimate" trend={overBudgetProjects.length > 0 ? "down" : null} />
        <KPICard icon={Award}         label="Task Completion"     value={`${completionRate}%`}          sub={`${doneTasks}/${totalTasks} tasks`} />
        <KPICard icon={Clock}         label="Outstanding"         value={formatINR(outstanding)}        sub="Unpaid invoices" trend={outstanding > 0 ? "down" : null} />
        <KPICard icon={AlertTriangle} label="Overdue Invoices"    value={String(overdueCount)}          sub="Past due date" trend={overdueCount > 0 ? "down" : null} />
      </div>

      {/* ── Charts Row 1 ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Bar: Revenue by Discipline */}
        <Card className="border-border/40">
          <CardHeader className="pb-2"><CardTitle className="text-sm">Revenue by Discipline</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={revenueByDiscipline} margin={{ top: 4, right: 8, left: 0, bottom: 40 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border) / 0.3)" />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} angle={-25} textAnchor="end" />
                <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} tickFormatter={v => `₹${(v/1000).toFixed(0)}k`} />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="value" name="Revenue" fill="hsl(24 100% 55%)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Pie: Pipeline Stage Mix */}
        <Card className="border-border/40">
          <CardHeader className="pb-2"><CardTitle className="text-sm">Pipeline Stage Mix</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={stageMix} cx="50%" cy="50%" outerRadius={80} dataKey="value" nameKey="name" label={(props: any) => `${props.name ?? ""} ${((props.percent ?? 0) * 100).toFixed(0)}%`} labelLine={false}>
                  {stageMix.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                </Pie>
                <Tooltip content={<ChartTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* ── Charts Row 2 ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Line: Monthly Revenue Trend */}
        <Card className="border-border/40">
          <CardHeader className="pb-2"><CardTitle className="text-sm">Monthly Revenue Trend</CardTitle></CardHeader>
          <CardContent>
            {monthlyRevenue.length === 0 ? (
              <div className="h-[200px] flex items-center justify-center text-sm text-muted-foreground">No paid invoices yet</div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={monthlyRevenue} margin={{ top: 4, right: 8, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border) / 0.3)" />
                  <XAxis dataKey="month" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
                  <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} tickFormatter={v => `₹${(v/1000).toFixed(0)}k`} />
                  <Tooltip content={<ChartTooltip />} />
                  <Line type="monotone" dataKey="revenue" name="Revenue" stroke="hsl(142 71% 45%)" strokeWidth={2} dot={{ fill: "hsl(142 71% 45%)", r: 3 }} activeDot={{ r: 5 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Bar: Team Utilisation per Member */}
        <Card className="border-border/40">
          <CardHeader className="pb-2"><CardTitle className="text-sm">Team Utilisation</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={memberUtilisation} layout="vertical" margin={{ top: 4, right: 40, left: 8, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border) / 0.3)" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} tickFormatter={v => `${v}%`} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} width={55} />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="pct" name="Utilisation %" radius={[0, 4, 4, 0]}>
                  {memberUtilisation.map((m, i) => (
                    <Cell key={i} fill={m.pct >= 90 ? "hsl(0 84% 60%)" : m.pct >= 70 ? "hsl(142 71% 45%)" : "hsl(38 92% 50%)"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* ── Over-Budget Table ── */}
      {overBudgetData.length > 0 && (
        <Card className="border-border/40 border-red-400/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2 text-[hsl(0_84%_60%)]">
              <AlertTriangle className="h-4 w-4" /> Over-Budget Projects
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/40">
                  {["Project", "Est. Hours", "Logged Hours", "Overage"].map(h => (
                    <th key={h} className="px-4 py-2.5 text-left text-xs font-medium text-muted-foreground">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {overBudgetData.map(row => (
                  <tr key={row.name} className="border-b border-border/20 hover:bg-muted/10">
                    <td className="px-4 py-2.5 text-xs font-medium">{row.name}</td>
                    <td className="px-4 py-2.5 text-xs font-mono">{row.estHrs.toFixed(1)}h</td>
                    <td className="px-4 py-2.5 text-xs font-mono">{row.logHrs.toFixed(1)}h</td>
                    <td className="px-4 py-2.5">
                      <span className="text-xs font-mono font-bold text-[hsl(0_84%_60%)]">+{row.overage}%</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
