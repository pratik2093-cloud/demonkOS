"use client"

import { useState, useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { formatINR } from "@/lib/pricing"
import { ChevronLeft, ChevronRight, TrendingUp, TrendingDown, Clock, CheckCircle2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface Invoice {
  id: string
  project_id: string
  milestone_name: string
  amount: number
  total_amount: number
  status: string
  due_date: string | null
  paid_date: string | null
  invoice_number: string
  projects: { name: string; clients: { name: string } | null } | null
}

const STATUS_COLOR: Record<string, string> = {
  PAID: "bg-[hsl(142_71%_45%)] text-black",
  INVOICE_SENT: "bg-[hsl(217_91%_60%)] text-white",
  OVERDUE: "bg-[hsl(0_84%_60%)] text-white",
  NOT_INVOICED: "bg-muted text-muted-foreground",
}

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate()
}

function getFirstDayOfMonth(year: number, month: number) {
  return new Date(year, month, 1).getDay()
}

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"]

export function RevenueCalendarClient({ invoices }: { invoices: Invoice[] }) {
  const today = new Date()
  const [year, setYear]   = useState(today.getFullYear())
  const [month, setMonth] = useState(today.getMonth())
  const [view, setView]   = useState<"calendar" | "list">("calendar")

  const prevMonth = () => { if (month === 0) { setMonth(11); setYear(y => y - 1) } else setMonth(m => m - 1) }
  const nextMonth = () => { if (month === 11) { setMonth(0); setYear(y => y + 1) } else setMonth(m => m + 1) }

  // Filter invoices that have events in this month
  const monthInvoices = useMemo(() => {
    return invoices.filter(inv => {
      const dueMatch  = inv.due_date  && new Date(inv.due_date).getFullYear()  === year && new Date(inv.due_date).getMonth()  === month
      const paidMatch = inv.paid_date && new Date(inv.paid_date).getFullYear() === year && new Date(inv.paid_date).getMonth() === month
      return dueMatch || paidMatch
    })
  }, [invoices, year, month])

  // Build calendar day map: day → invoices due or paid
  const dayMap = useMemo(() => {
    const map: Record<number, Invoice[]> = {}
    for (const inv of monthInvoices) {
      const dueDate  = inv.due_date  ? new Date(inv.due_date)  : null
      const paidDate = inv.paid_date ? new Date(inv.paid_date) : null

      const day = dueDate?.getFullYear() === year && dueDate?.getMonth() === month
        ? dueDate.getDate()
        : paidDate?.getFullYear() === year && paidDate?.getMonth() === month
          ? paidDate.getDate()
          : null

      if (day) {
        if (!map[day]) map[day] = []
        map[day].push(inv)
      }
    }
    return map
  }, [monthInvoices, year, month])

  // KPI summary for the month
  const summary = useMemo(() => {
    let expected = 0, received = 0, outstanding = 0
    for (const inv of monthInvoices) {
      if (inv.status === "PAID") received += Number(inv.total_amount)
      else if (["INVOICE_SENT", "OVERDUE"].includes(inv.status)) { expected += Number(inv.total_amount); outstanding += Number(inv.total_amount) }
    }
    return { expected, received, outstanding, total: expected + received }
  }, [monthInvoices])

  const daysInMonth  = getDaysInMonth(year, month)
  const firstDay     = getFirstDayOfMonth(year, month)

  return (
    <div className="space-y-6">
      {/* KPI Banner */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Expected This Month",  value: formatINR(summary.expected),    icon: Clock,        color: "text-[hsl(38_92%_50%)]" },
          { label: "Received This Month",  value: formatINR(summary.received),    icon: CheckCircle2, color: "text-[hsl(142_71%_45%)]" },
          { label: "Outstanding",          value: formatINR(summary.outstanding), icon: TrendingDown, color: "text-[hsl(0_84%_60%)]" },
          { label: "Invoices This Month",  value: monthInvoices.length.toString(), icon: TrendingUp,  color: "text-primary" },
        ].map(kpi => (
          <Card key={kpi.label} className="glass border-border/40">
            <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-xs font-medium text-muted-foreground">{kpi.label}</CardTitle>
              <kpi.icon className={`h-4 w-4 ${kpi.color}`} />
            </CardHeader>
            <CardContent>
              <div className={`text-xl font-bold font-mono ${kpi.color}`}>{kpi.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Calendar Controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={prevMonth}><ChevronLeft className="h-4 w-4" /></Button>
          <h2 className="text-lg font-semibold min-w-[180px] text-center">{MONTHS[month]} {year}</h2>
          <Button variant="ghost" size="sm" onClick={nextMonth}><ChevronRight className="h-4 w-4" /></Button>
          <Button variant="ghost" size="sm" onClick={() => { setMonth(today.getMonth()); setYear(today.getFullYear()) }}
            className="text-xs text-muted-foreground">Today</Button>
        </div>
        <div className="flex gap-1 rounded-lg bg-muted/40 p-1">
          {(["calendar","list"] as const).map(v => (
            <button key={v} onClick={() => setView(v)}
              className={cn("px-3 py-1 rounded text-xs font-medium transition-all capitalize",
                view === v ? "bg-background shadow text-foreground" : "text-muted-foreground hover:text-foreground"
              )}>{v}</button>
          ))}
        </div>
      </div>

      {view === "calendar" ? (
        /* Calendar Grid */
        <Card className="glass border-border/40 overflow-hidden">
          <CardContent className="p-0">
            {/* Day headers */}
            <div className="grid grid-cols-7 border-b border-border/50">
              {["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(d => (
                <div key={d} className="text-center text-xs font-medium text-muted-foreground py-2">{d}</div>
              ))}
            </div>
            {/* Days */}
            <div className="grid grid-cols-7">
              {Array.from({ length: firstDay }, (_, i) => (
                <div key={`empty-${i}`} className="min-h-[80px] border-r border-b border-border/30 bg-muted/10" />
              ))}
              {Array.from({ length: daysInMonth }, (_, i) => {
                const day = i + 1
                const isToday = day === today.getDate() && month === today.getMonth() && year === today.getFullYear()
                const dayInvs = dayMap[day] ?? []
                return (
                  <div key={day} className={cn(
                    "min-h-[80px] border-r border-b border-border/30 p-1 transition-colors hover:bg-muted/20",
                    isToday && "bg-primary/5 border-primary/30"
                  )}>
                    <div className={cn(
                      "w-6 h-6 flex items-center justify-center rounded-full text-xs font-medium mb-1",
                      isToday ? "bg-primary text-primary-foreground" : "text-muted-foreground"
                    )}>{day}</div>
                    <div className="space-y-0.5">
                      {dayInvs.map(inv => (
                        <div key={inv.id}
                          title={`${inv.projects?.name} — ${inv.milestone_name} — ${formatINR(Number(inv.total_amount))}`}
                          className={cn(
                            "text-[10px] px-1 py-0.5 rounded truncate cursor-default leading-tight",
                            STATUS_COLOR[inv.status] ?? STATUS_COLOR.NOT_INVOICED
                          )}>
                          {formatINR(Number(inv.total_amount))}
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      ) : (
        /* List View */
        <Card className="glass border-border/40">
          <CardContent className="p-0">
            {!monthInvoices.length ? (
              <div className="text-center py-16 text-muted-foreground text-sm">
                No invoices due or paid this month
              </div>
            ) : (
              <div className="divide-y divide-border/40">
                {monthInvoices
                  .sort((a, b) => {
                    const da = new Date(a.due_date ?? a.paid_date ?? "").getTime()
                    const db = new Date(b.due_date ?? b.paid_date ?? "").getTime()
                    return da - db
                  })
                  .map(inv => {
                    const isOverdue = inv.status !== "PAID" && inv.due_date && new Date(inv.due_date) < today
                    return (
                      <div key={inv.id} className="flex items-center gap-4 px-4 py-3 hover:bg-muted/20 transition-colors">
                        <div className="min-w-[80px] text-xs text-muted-foreground">
                          {inv.due_date ? new Date(inv.due_date).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "—"}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{inv.projects?.name ?? "—"}</p>
                          <p className="text-xs text-muted-foreground truncate">{inv.milestone_name} · {inv.invoice_number}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-mono font-semibold text-primary">{formatINR(Number(inv.total_amount))}</p>
                          {inv.paid_date && (
                            <p className="text-xs text-[hsl(142_71%_45%)]">
                              Paid {new Date(inv.paid_date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                            </p>
                          )}
                        </div>
                        <Badge
                          variant={inv.status === "PAID" ? "success" : isOverdue ? "destructive" : "secondary"}
                          className="text-[10px] shrink-0"
                        >
                          {isOverdue && inv.status !== "PAID" ? "OVERDUE" : inv.status.replace("_", " ")}
                        </Badge>
                      </div>
                    )
                  })}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Legend */}
      <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
        {[
          { label: "Paid",          color: "bg-[hsl(142_71%_45%)]" },
          { label: "Invoice Sent",  color: "bg-[hsl(217_91%_60%)]" },
          { label: "Overdue",       color: "bg-[hsl(0_84%_60%)]" },
          { label: "Not Invoiced",  color: "bg-muted" },
        ].map(l => (
          <span key={l.label} className="flex items-center gap-1.5">
            <span className={cn("w-3 h-3 rounded-sm", l.color)} />
            {l.label}
          </span>
        ))}
      </div>
    </div>
  )
}
