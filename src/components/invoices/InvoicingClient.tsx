"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { formatINR } from "@/lib/pricing"
import {
  SUPPORTED_CURRENCIES,
  CurrencyCode,
  formatCurrency,
  convertToINR,
} from "@/lib/currencies"
import {
  Loader2,
  FileText,
  Download,
  Plus,
  CheckCircle2,
  AlertTriangle,
  Clock,
  DollarSign,
  Globe,
  Receipt,
  Copy,
  Check,
  ExternalLink,
  ShieldCheck,
  X,
} from "lucide-react"
import { cn } from "@/lib/utils"

interface Invoice {
  id: string
  invoice_number: string
  milestone_name: string
  amount: number
  cgst: number
  sgst: number
  igst: number
  total_amount: number
  status: string
  due_date: string | null
  paid_date: string | null
  is_inter_state: boolean
  created_at: string
  currency?: CurrencyCode
  utr_reference?: string | null
  payment_method?: string | null
  payment_receipt_url?: string | null
}

interface Client {
  name: string
  gst_number?: string
  location?: string
  is_inter_state?: boolean
}

interface Props {
  projectId: string
  quotedPrice: number
  initialInvoices: Invoice[]
  client: Client | null
  role: string
  onInvoicesChange?: (invoices: Invoice[]) => void
}

const STATUS_CONFIG: Record<string, { label: string; variant: string; icon: React.ElementType }> = {
  NOT_INVOICED:  { label: "Not Invoiced",   variant: "secondary",    icon: Clock },
  INVOICE_SENT:  { label: "Invoice Sent",   variant: "info",         icon: FileText },
  PAID:          { label: "Paid",           variant: "success",      icon: CheckCircle2 },
  OVERDUE:       { label: "Overdue",        variant: "destructive",  icon: AlertTriangle },
}

const MILESTONE_PRESETS = [
  { label: "40/30/30 Split", splits: [{ name: "Advance (40%)", pct: 40 }, { name: "Mid-Delivery (30%)", pct: 30 }, { name: "Final Delivery (30%)", pct: 30 }] },
  { label: "35/65 Split",   splits: [{ name: "Advance (35%)", pct: 35 }, { name: "Final Delivery (65%)", pct: 65 }] },
  { label: "50/50 Split",   splits: [{ name: "Advance (50%)", pct: 50 }, { name: "Final Delivery (50%)", pct: 50 }] },
]

function isOverdue(inv: Invoice) {
  if (inv.status === "PAID") return false
  if (!inv.due_date) return false
  return new Date().getTime() - new Date(inv.due_date).getTime() > 7 * 24 * 60 * 60 * 1000
}

export function InvoicingClient({ projectId, quotedPrice, initialInvoices, client, role, onInvoicesChange }: Props) {
  const [invoices, setInvoices] = useState<Invoice[]>(initialInvoices)

  const updateInvoicesState = (next: Invoice[] | ((prev: Invoice[]) => Invoice[])) => {
    setInvoices(prev => {
      const resolved = typeof next === "function" ? next(prev) : next
      onInvoicesChange?.(resolved)
      return resolved
    })
  }
  const [selectedCurrency, setSelectedCurrency] = useState<CurrencyCode>("INR")
  const [showForm, setShowForm] = useState(false)
  const [milestoneName, setMilestoneName] = useState("")
  const [amount, setAmount] = useState("")
  const [dueDate, setDueDate] = useState("")
  const [isInterState, setIsInterState] = useState(client?.is_inter_state ?? false)
  const [saving, setSaving] = useState(false)
  const [updatingId, setUpdatingId] = useState<string | null>(null)
  const [downloadingId, setDownloadingId] = useState<string | null>(null)
  const [copiedUtr, setCopiedUtr] = useState<string | null>(null)

  // Payment Recording Modal State
  const [activePaymentInv, setActivePaymentInv] = useState<Invoice | null>(null)
  const [utrInput, setUtrInput] = useState("")
  const [paymentMethod, setPaymentMethod] = useState("BANK_WIRE")
  const [paymentReceiptUrl, setPaymentReceiptUrl] = useState("")
  const [paidDateInput, setPaidDateInput] = useState(new Date().toISOString().split("T")[0])
  const [recordingPayment, setRecordingPayment] = useState(false)

  const canEdit = ["DIRECTOR", "PM"].includes(role)

  // ── Summary calculations (Converted to base INR for KPIs) ──
  const totalInvoiced = invoices
    .filter(i => i.status !== "NOT_INVOICED")
    .reduce((s, i) => s + convertToINR(Number(i.amount), i.currency || "INR"), 0)

  const totalPaid = invoices
    .filter(i => i.status === "PAID")
    .reduce((s, i) => s + convertToINR(Number(i.total_amount), i.currency || "INR"), 0)

  const outstanding = totalInvoiced - totalPaid

  // ── Milestone preset generator ────────────────────────────
  const generateMilestones = async (splits: { name: string; pct: number }[]) => {
    if (!canEdit) return
    setSaving(true)
    const inter = isInterState
    for (const split of splits) {
      const amt = (quotedPrice * split.pct) / 100
      const res = await fetch("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          milestoneName: split.name,
          amount: amt,
          isInterState: inter,
          currency: selectedCurrency,
        }),
      })
      const data = await res.json()
      if (data.id) updateInvoicesState(prev => [...prev, { ...data, currency: selectedCurrency }])
    }
    setSaving(false)
  }

  // ── Single invoice create ─────────────────────────────────
  const createInvoice = async () => {
    if (!milestoneName.trim() || !amount) return
    setSaving(true)
    const res = await fetch("/api/invoices", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        projectId,
        milestoneName: milestoneName.trim(),
        amount: parseFloat(amount),
        isInterState,
        dueDate: dueDate || null,
        currency: selectedCurrency,
      }),
    })
    const data = await res.json()
    if (data.id) {
      updateInvoicesState(prev => [...prev, { ...data, currency: selectedCurrency }])
      setShowForm(false)
      setMilestoneName("")
      setAmount("")
      setDueDate("")
    }
    setSaving(false)
  }

  // ── Open Payment Recording Modal ─────────────────────────
  const openPaymentModal = (inv: Invoice) => {
    setActivePaymentInv(inv)
    setUtrInput(inv.utr_reference || "")
    setPaymentMethod(inv.payment_method || "BANK_WIRE")
    setPaymentReceiptUrl(inv.payment_receipt_url || "")
    setPaidDateInput(inv.paid_date || new Date().toISOString().split("T")[0])
  }

  // ── Submit Payment Recording ──────────────────────────────
  const handleSavePayment = async () => {
    if (!activePaymentInv) return
    setRecordingPayment(true)

    const payload = {
      status: "PAID",
      paidDate: paidDateInput,
      utrReference: utrInput.trim() || null,
      paymentMethod,
      paymentReceiptUrl: paymentReceiptUrl.trim() || null,
    }

    try {
      const res = await fetch(`/api/invoices/${activePaymentInv.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      if (res.ok) {
        updateInvoicesState(prev =>
          prev.map(i =>
            i.id === activePaymentInv.id
              ? {
                  ...i,
                  status: "PAID",
                  paid_date: paidDateInput,
                  utr_reference: utrInput.trim() || null,
                  payment_method: paymentMethod,
                  payment_receipt_url: paymentReceiptUrl.trim() || null,
                }
              : i
          )
        )
        setActivePaymentInv(null)
      }
    } catch (err) {
      console.error("Failed to record payment:", err)
    } finally {
      setRecordingPayment(false)
    }
  }

  // ── Quick Status update ───────────────────────────────────
  const updateStatus = async (inv: Invoice, newStatus: string) => {
    if (newStatus === "PAID") {
      openPaymentModal(inv)
      return
    }

    setUpdatingId(inv.id)
    await fetch(`/api/invoices/${inv.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus, paidDate: null }),
    })
    updateInvoicesState(prev => prev.map(i => (i.id === inv.id ? { ...i, status: newStatus, paid_date: null } : i)))
    setUpdatingId(null)
  }

  // ── Copy UTR Reference ───────────────────────────────────
  const handleCopyUtr = (utr: string) => {
    navigator.clipboard.writeText(utr)
    setCopiedUtr(utr)
    setTimeout(() => setCopiedUtr(null), 2000)
  }

  // ── Download PDF ──────────────────────────────────────────
  const downloadPDF = async (inv: Invoice) => {
    setDownloadingId(inv.id)
    const res = await fetch(`/api/invoices/${inv.id}/pdf`)
    if (res.ok) {
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `${inv.invoice_number}.pdf`
      a.click()
      URL.revokeObjectURL(url)
    }
    setDownloadingId(null)
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Summary KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: "Quoted Price",    value: formatINR(quotedPrice),   cls: "text-primary" },
          { label: "Total Invoiced",  value: formatINR(totalInvoiced), cls: "text-amber-400" },
          { label: "Total Received",  value: formatINR(totalPaid),     cls: "text-emerald-400" },
          { label: "Outstanding",     value: formatINR(outstanding),   cls: outstanding > 0 ? "text-destructive" : "text-muted-foreground" },
        ].map(k => (
          <Card key={k.label} className="bg-slate-900/80 border-slate-800 shadow-md">
            <CardContent className="p-3.5">
              <p className="text-xs text-muted-foreground">{k.label}</p>
              <p className={cn("text-lg font-mono font-bold mt-0.5", k.cls)}>{k.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Currency & Milestone Schedule Generator */}
      {canEdit && invoices.length === 0 && (
        <Card className="border-slate-800 bg-slate-900/70 shadow-lg border-dashed">
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                <Globe className="h-4 w-4 text-primary" /> Multi-Currency Payment Schedule
              </CardTitle>
              <CardDescription>Select invoicing currency and generate milestone presets</CardDescription>
            </div>
            {/* Currency Pill Selector */}
            <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
              {(Object.keys(SUPPORTED_CURRENCIES) as CurrencyCode[]).map(cur => (
                <button
                  key={cur}
                  type="button"
                  onClick={() => setSelectedCurrency(cur)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold font-mono transition-all ${
                    selectedCurrency === cur
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {cur}
                </button>
              ))}
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                id="interstate"
                checked={isInterState}
                onChange={e => setIsInterState(e.target.checked)}
                className="rounded border-input bg-slate-800 accent-primary"
              />
              <label htmlFor="interstate" className="text-muted-foreground cursor-pointer">
                {selectedCurrency === "INR"
                  ? "Inter-state Domestic Client (IGST 18%)"
                  : "Zero-Rated Foreign Export (0% GST / LUT compliance)"}
              </label>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {MILESTONE_PRESETS.map(preset => (
                <Button
                  key={preset.label}
                  variant="outline"
                  size="sm"
                  onClick={() => generateMilestones(preset.splits)}
                  disabled={saving}
                  className="bg-slate-800/80 hover:bg-slate-700 text-xs font-semibold"
                >
                  {saving ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : null}
                  {preset.label}
                </Button>
              ))}
            </div>
            <p className="text-[11px] text-muted-foreground font-mono">
              Base studio investment: {formatINR(quotedPrice)}
              {selectedCurrency !== "INR" && (
                <span className="text-primary font-semibold ml-1">
                  (≈ {formatCurrency(quotedPrice / SUPPORTED_CURRENCIES[selectedCurrency].standardFxRateToINR, selectedCurrency)})
                </span>
              )}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Invoices Table Card */}
      <Card className="border-slate-800 bg-slate-900/80 shadow-lg">
        <CardHeader className="pb-3 flex flex-row items-center justify-between">
          <div className="flex items-center gap-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
              <FileText className="h-4 w-4 text-primary" /> Milestone Invoices ({invoices.length})
            </CardTitle>
          </div>
          {canEdit && (
            <Button
              size="sm"
              variant="outline"
              className="h-8 text-xs font-semibold flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700"
              onClick={() => setShowForm(v => !v)}
            >
              <Plus className="h-3.5 w-3.5" /> Add Invoice
            </Button>
          )}
        </CardHeader>

        {/* Add Invoice Form Drawer */}
        {showForm && (
          <CardContent className="pt-0 pb-4 border-b border-slate-800">
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
              <Input
                placeholder="Milestone name (e.g. Advance 40%)"
                value={milestoneName}
                onChange={e => setMilestoneName(e.target.value)}
                className="text-xs bg-slate-950 sm:col-span-2"
              />
              <Input
                type="number"
                placeholder={`Amount in ${selectedCurrency}`}
                value={amount}
                onChange={e => setAmount(e.target.value)}
                className="text-xs font-mono bg-slate-950"
              />
              <Input
                type="date"
                value={dueDate}
                onChange={e => setDueDate(e.target.value)}
                className="text-xs bg-slate-950"
              />
              <Button onClick={createInvoice} disabled={saving} className="h-9 text-xs font-semibold bg-primary hover:bg-primary/90">
                {saving ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : null} Create
              </Button>
            </div>
          </CardContent>
        )}

        <CardContent className="p-0">
          {invoices.length === 0 ? (
            <p className="text-center py-10 text-xs text-muted-foreground">
              No invoices generated yet. Use the payment schedule generator above.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-950/40 text-muted-foreground">
                    <th className="px-4 py-3 text-left font-medium">Invoice #</th>
                    <th className="px-4 py-3 text-left font-medium">Milestone</th>
                    <th className="px-4 py-3 text-left font-medium">Amount</th>
                    <th className="px-4 py-3 text-left font-medium">GST / Tax</th>
                    <th className="px-4 py-3 text-left font-medium">Total</th>
                    <th className="px-4 py-3 text-left font-medium">Status &amp; UTR</th>
                    <th className="px-4 py-3 text-left font-medium">Due Date</th>
                    <th className="px-4 py-3 text-left font-medium">Paid Date</th>
                    <th className="px-4 py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {invoices.map(inv => {
                    const cfg = STATUS_CONFIG[inv.status] ?? STATUS_CONFIG.NOT_INVOICED
                    const Icon = cfg.icon
                    const overdue = isOverdue(inv) && inv.status !== "PAID"
                    const effectiveStatus = overdue && inv.status !== "OVERDUE" ? "OVERDUE" : inv.status
                    const invCurrency = inv.currency || "INR"

                    return (
                      <tr key={inv.id} className={cn("hover:bg-slate-800/30 transition-colors", overdue && "bg-destructive/5")}>
                        <td className="px-4 py-3 font-mono font-bold text-primary">{inv.invoice_number}</td>
                        <td className="px-4 py-3 font-semibold text-foreground max-w-[160px] truncate">{inv.milestone_name}</td>
                        <td className="px-4 py-3 font-mono">
                          {formatCurrency(Number(inv.amount), invCurrency)}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {invCurrency !== "INR" ? (
                            <Badge variant="outline" className="text-[10px] text-muted-foreground py-0">Export 0%</Badge>
                          ) : inv.is_inter_state ? (
                            <span>IGST {formatINR(Number(inv.igst))}</span>
                          ) : (
                            <span>CGST {formatINR(Number(inv.cgst))}</span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono font-bold text-foreground">
                          {formatCurrency(Number(inv.total_amount), invCurrency)}
                        </td>

                        {/* Status & UTR Column */}
                        <td className="px-4 py-3">
                          <div className="space-y-1">
                            {canEdit ? (
                              <select
                                value={effectiveStatus}
                                onChange={e => updateStatus(inv, e.target.value)}
                                disabled={updatingId === inv.id}
                                className={cn(
                                  "text-[10px] font-semibold rounded-lg px-2 py-1 border border-slate-700 bg-slate-900 cursor-pointer shadow-sm",
                                  inv.status === "PAID" && "text-emerald-400 border-emerald-500/30 bg-emerald-500/10",
                                  overdue && "text-destructive border-destructive/40"
                                )}
                              >
                                <option value="NOT_INVOICED">Not Invoiced</option>
                                <option value="INVOICE_SENT">Invoice Sent</option>
                                <option value="PAID">Paid (Record UTR)</option>
                                <option value="OVERDUE">Overdue</option>
                              </select>
                            ) : (
                              <Badge variant={cfg.variant as any} className="text-[10px] gap-1">
                                <Icon className="h-3 w-3" />{cfg.label}
                              </Badge>
                            )}

                            {/* UTR Pill if logged */}
                            {inv.utr_reference && (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleCopyUtr(inv.utr_reference!)}
                                  className="inline-flex items-center gap-1 text-[10px] font-mono text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 px-1.5 py-0.5 rounded border border-emerald-500/30"
                                  title="Click to copy UTR"
                                >
                                  {copiedUtr === inv.utr_reference ? (
                                    <Check className="h-2.5 w-2.5 text-emerald-400" />
                                  ) : (
                                    <Copy className="h-2.5 w-2.5 text-muted-foreground" />
                                  )}
                                  UTR: {inv.utr_reference.slice(0, 10)}...
                                </button>
                                {inv.payment_receipt_url && (
                                  <a
                                    href={inv.payment_receipt_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-primary hover:text-primary/80"
                                    title="View Bank Receipt"
                                  >
                                    <ExternalLink className="h-3 w-3" />
                                  </a>
                                )}
                              </div>
                            )}
                          </div>
                        </td>

                        <td className="px-4 py-3 text-muted-foreground font-mono whitespace-nowrap">
                          {inv.due_date ? new Date(inv.due_date).toLocaleDateString("en-IN") : "—"}
                        </td>
                        <td className="px-4 py-3 font-mono whitespace-nowrap">
                          {inv.paid_date ? (
                            <span className="text-emerald-400 font-semibold">{new Date(inv.paid_date).toLocaleDateString("en-IN")}</span>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            {canEdit && inv.status !== "PAID" && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 text-[10px] font-semibold bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border-emerald-500/30"
                                onClick={() => openPaymentModal(inv)}
                              >
                                Record Payment
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 text-[10px] gap-1 text-muted-foreground hover:text-foreground"
                              onClick={() => downloadPDF(inv)}
                              disabled={downloadingId === inv.id}
                            >
                              {downloadingId === inv.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Download className="h-3 w-3" />}
                              PDF
                            </Button>
                          </div>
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

      {/* ── RECORD PAYMENT & UTR MODAL ── */}
      {activePaymentInv && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="bg-slate-900 border border-slate-700/90 shadow-2xl rounded-2xl w-full max-w-lg overflow-hidden animate-scale-in">
            <div className="p-5 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-emerald-400" /> Record Bank Payment &amp; UTR
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Invoice {activePaymentInv.invoice_number} • Total: {formatCurrency(Number(activePaymentInv.total_amount), activePaymentInv.currency || "INR")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActivePaymentInv(null)}
                className="p-1 rounded-lg hover:bg-slate-800 text-muted-foreground hover:text-foreground"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">Paid Date *</Label>
                  <Input
                    type="date"
                    value={paidDateInput}
                    onChange={e => setPaidDateInput(e.target.value)}
                    className="h-9 text-xs bg-slate-950 font-mono"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Payment Channel *</Label>
                  <select
                    value={paymentMethod}
                    onChange={e => setPaymentMethod(e.target.value)}
                    className="w-full h-9 rounded-lg border border-slate-700 bg-slate-950 px-3 text-xs shadow-sm"
                  >
                    <option value="BANK_WIRE">NEFT / RTGS Bank Wire</option>
                    <option value="UPI">UPI Instant Remittance</option>
                    <option value="SWIFT_WIRE">International SWIFT / IBAN Wire</option>
                    <option value="STRIPE_CARD">Corporate Credit / Debit Card</option>
                    <option value="CHEQUE">Bank Cheque / DD</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">Transaction UTR / Reference Number *</Label>
                <Input
                  placeholder="e.g. UTR1234567890 / SWIFT-REF-889"
                  value={utrInput}
                  onChange={e => setUtrInput(e.target.value)}
                  className="h-9 text-xs font-mono text-emerald-400 bg-slate-950"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">Bank Acknowledgment Receipt / Slip Link</Label>
                <Input
                  placeholder="https://drive.google.com/file/d/... or bank transaction receipt URL"
                  value={paymentReceiptUrl}
                  onChange={e => setPaymentReceiptUrl(e.target.value)}
                  className="h-9 text-xs bg-slate-950"
                />
              </div>
            </div>

            <div className="p-4 bg-slate-950/60 border-t border-slate-800 flex items-center justify-end gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setActivePaymentInv(null)}
                className="text-xs text-muted-foreground"
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleSavePayment}
                disabled={recordingPayment}
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-md"
              >
                {recordingPayment ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                Confirm Payment &amp; Mark Paid
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
