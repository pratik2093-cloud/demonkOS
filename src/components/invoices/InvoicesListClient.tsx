"use client"

import { useState } from "react"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { formatINR } from "@/lib/pricing"
import { Download, Loader2, AlertTriangle } from "lucide-react"
import { cn } from "@/lib/utils"

interface Invoice {
  id: string; invoice_number: string; milestone_name: string
  amount: number; total_amount: number; status: string
  due_date: string | null; paid_date: string | null; created_at: string
  projects: { id: string; name: string; clients: { name: string } | null } | null
}

const STATUS_COLORS: Record<string, string> = {
  NOT_INVOICED: "secondary", INVOICE_SENT: "info", PAID: "success", OVERDUE: "destructive",
}

export function InvoicesListClient({ invoices, role }: { invoices: Invoice[]; role: string }) {
  const [filterStatus, setFilterStatus] = useState("")
  const [downloadingId, setDownloadingId] = useState<string | null>(null)

  const filtered = invoices.filter(i => !filterStatus || i.status === filterStatus)

  const totalDue   = invoices.filter(i => i.status !== "PAID").reduce((s, i) => s + Number(i.total_amount), 0)
  const totalPaid  = invoices.filter(i => i.status === "PAID").reduce((s, i) => s + Number(i.total_amount), 0)
  const overdueCount = invoices.filter(i => {
    if (i.status === "PAID") return false
    if (!i.due_date) return false
    return new Date(i.due_date) < new Date()
  }).length

  const downloadPDF = async (inv: Invoice) => {
    setDownloadingId(inv.id)
    const res = await fetch(`/api/invoices/${inv.id}/pdf`)
    if (res.ok) {
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a"); a.href = url; a.download = `${inv.invoice_number}.pdf`; a.click()
      URL.revokeObjectURL(url)
    }
    setDownloadingId(null)
  }

  return (
    <div className="space-y-4">
      {/* Summary */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Outstanding",  value: formatINR(totalDue),  cls: totalDue > 0 ? "text-[hsl(38_92%_50%)]" : "text-muted-foreground" },
          { label: "Collected",    value: formatINR(totalPaid), cls: "text-[hsl(142_71%_45%)]" },
          { label: "Overdue",      value: String(overdueCount), cls: overdueCount > 0 ? "text-[hsl(0_84%_60%)]" : "text-muted-foreground" },
        ].map(k => (
          <Card key={k.label} className="glass border-border/40">
            <CardContent className="p-3">
              <p className="text-xs text-muted-foreground">{k.label}</p>
              <p className={cn("text-2xl font-mono font-bold", k.cls)}>{k.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <div className="flex gap-2 flex-wrap">
        {["", "NOT_INVOICED", "INVOICE_SENT", "PAID", "OVERDUE"].map(s => (
          <button key={s} onClick={() => setFilterStatus(s)}
            className={cn("text-xs px-3 py-1.5 rounded-full border transition-colors",
              filterStatus === s ? "bg-primary text-primary-foreground border-primary" : "border-border/50 text-muted-foreground hover:border-primary/40")}>
            {s === "" ? "All" : s.replace(/_/g, " ")}
          </button>
        ))}
      </div>

      {/* Table */}
      <Card className="border-border/40">
        <CardContent className="p-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border/50">
                {["Invoice #", "Milestone", "Project / Client", "Total", "Status", "Due Date", ""].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr><td colSpan={7} className="text-center py-12 text-muted-foreground text-sm">No invoices found</td></tr>
              )}
              {filtered.map(inv => {
                const overdue = inv.status !== "PAID" && inv.due_date && new Date(inv.due_date) < new Date()
                return (
                  <tr key={inv.id} className={cn("border-b border-border/20 hover:bg-muted/10 transition-colors group", overdue && "bg-red-500/5")}>
                    <td className="px-4 py-3 font-mono text-xs text-primary font-semibold">{inv.invoice_number}</td>
                    <td className="px-4 py-3 text-xs">{inv.milestone_name}</td>
                    <td className="px-4 py-3">
                      <Link href={`/dashboard/projects/${inv.projects?.id}/invoicing`} className="text-xs font-medium hover:text-primary transition-colors">
                        {inv.projects?.name ?? "—"}
                      </Link>
                      <p className="text-[11px] text-muted-foreground">{inv.projects?.clients?.name ?? "No client"}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs font-bold">{formatINR(Number(inv.total_amount))}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        {overdue && <AlertTriangle className="h-3 w-3 text-red-400" />}
                        <Badge variant={(STATUS_COLORS[inv.status] ?? "secondary") as any} className="text-[9px]">
                          {inv.status.replace(/_/g, " ")}
                        </Badge>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground font-mono">
                      {inv.due_date ? new Date(inv.due_date).toLocaleDateString("en-IN") : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <Button size="sm" variant="ghost" className="h-6 text-[10px] gap-1 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={() => downloadPDF(inv)} disabled={downloadingId === inv.id}>
                        {downloadingId === inv.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Download className="h-3 w-3" />}
                        PDF
                      </Button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  )
}
