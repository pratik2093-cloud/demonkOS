"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { toast } from "sonner"
import {
  Plus,
  Trash2,
  Receipt,
  FileText,
  DollarSign,
  Globe,
  ExternalLink,
  Loader2,
  TrendingDown,
  Percent,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { SUPPORTED_CURRENCIES, CurrencyCode, formatCurrency, convertToINR } from "@/lib/currencies"
import { formatINR } from "@/lib/pricing"

export interface Expense {
  id: string
  project_id: string
  category: string
  description: string
  vendor: string | null
  amount: number
  expense_date: string
  created_at: string
  currency?: CurrencyCode
  receipt_url?: string | null
  payment_reference?: string | null
}

export function ExpenseTrackerClient({
  projectId,
  quotedPrice,
  initialExpenses,
  role,
  onExpensesChange,
}: {
  projectId: string
  quotedPrice: number
  initialExpenses: Expense[]
  role: string
  onExpensesChange?: (expenses: Expense[]) => void
}) {
  const router = useRouter()
  const canEdit = ["DIRECTOR", "PM"].includes(role)

  const [expenses, setExpenses] = useState<Expense[]>(initialExpenses)
  const [prevInitialExpenses, setPrevInitialExpenses] = useState(initialExpenses)
  if (prevInitialExpenses !== initialExpenses) {
    setPrevInitialExpenses(initialExpenses)
    setExpenses(initialExpenses)
  }

  const updateExpensesState = (next: Expense[] | ((prev: Expense[]) => Expense[])) => {
    setExpenses(prev => {
      const resolved = typeof next === "function" ? next(prev) : next
      onExpensesChange?.(resolved)
      return resolved
    })
  }

  const [showAdd, setShowAdd] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Form state
  const [category, setCategory] = useState("SOFTWARE")
  const [description, setDescription] = useState("")
  const [vendor, setVendor] = useState("")
  const [amount, setAmount] = useState("")
  const [expenseDate, setExpenseDate] = useState(new Date().toISOString().split("T")[0])
  const [currency, setCurrency] = useState<CurrencyCode>("INR")
  const [receiptUrl, setReceiptUrl] = useState("")
  const [paymentRef, setPaymentRef] = useState("")
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null)

  const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.amount), 0)
  const netMargin = quotedPrice - totalExpenses
  const marginPercentage = quotedPrice > 0 ? (netMargin / quotedPrice) * 100 : 0
  const expensesPercentage = quotedPrice > 0 ? (totalExpenses / quotedPrice) * 100 : 0

  const handleAddExpense = async () => {
    if (!amount || isNaN(Number(amount)) || !expenseDate) return
    setIsSubmitting(true)

    const rawAmt = Number(amount)
    const fxRate = SUPPORTED_CURRENCIES[currency]?.standardFxRateToINR || 1.0
    const inrAmt = convertToINR(rawAmt, currency, fxRate)

    try {
      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          category,
          description,
          vendor: vendor || null,
          amount: rawAmt,
          currency,
          receiptUrl: receiptUrl.trim() || null,
          paymentReference: paymentRef.trim() || null,
          expenseDate,
        }),
      })

      if (res.ok) {
        const newExpense = await res.json()
        updateExpensesState([
          {
            ...newExpense,
            amount: inrAmt,
            currency,
            receipt_url: receiptUrl.trim() || null,
            payment_reference: paymentRef.trim() || null,
          },
          ...expenses,
        ])
        setShowAdd(false)
        setDescription("")
        setVendor("")
        setAmount("")
        setReceiptUrl("")
        setPaymentRef("")
        router.refresh()
      }
    } catch (err) {
      console.error("Failed to add expense:", err)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = (id: string) => {
    setPendingDeleteId(id)
  }

  const confirmDeleteExpense = async () => {
    if (!pendingDeleteId) return
    const id = pendingDeleteId
    const res = await fetch(`/api/expenses/${id}`, { method: "DELETE" })
    if (res.ok) {
      updateExpensesState(expenses.filter(e => e.id !== id))
      toast.success("Expense deleted")
      router.refresh()
    } else {
      toast.error("Failed to delete expense")
    }
  }

  const categoryColors: Record<string, string> = {
    SOFTWARE: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    CONTRACTOR: "bg-purple-500/10 text-purple-400 border-purple-500/20",
    VENDOR: "bg-amber-500/10 text-amber-400 border-amber-500/20",
    TRAVEL: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    PRINTING: "bg-pink-500/10 text-pink-400 border-pink-500/20",
    SUBSCRIPTIONS: "bg-cyan-500/10 text-cyan-400 border-cyan-500/20",
    OTHER: "bg-slate-500/10 text-slate-400 border-slate-500/20",
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top 3 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="bg-slate-900/80 border-slate-800 shadow-md">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Project Revenue (Quoted)</p>
            <p className="text-xl font-mono font-bold text-amber-400 mt-1">{formatINR(quotedPrice)}</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/80 border-slate-800 shadow-md">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground">Total Expenses</p>
              <span className="text-[11px] font-mono text-muted-foreground">{expensesPercentage.toFixed(1)}% of rev</span>
            </div>
            <p className={cn("text-xl font-mono font-bold mt-1", expensesPercentage > 30 ? "text-destructive" : "text-foreground")}>
              {formatINR(totalExpenses)}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/80 border-slate-800 shadow-md">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground">Net Studio Margin</p>
              <span className={cn("text-[11px] font-mono font-bold", netMargin >= 0 ? "text-emerald-400" : "text-destructive")}>
                {marginPercentage.toFixed(1)}%
              </span>
            </div>
            <p className={cn("text-xl font-mono font-bold mt-1", netMargin >= 0 ? "text-emerald-400" : "text-destructive")}>
              {formatINR(netMargin)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Expenses Table Card */}
      <Card className="border-slate-800 bg-slate-900/80 shadow-lg">
        <CardHeader className="pb-3 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
              <Receipt className="h-4 w-4 text-primary" /> Project Cost Ledger &amp; Receipts ({expenses.length})
            </CardTitle>
            <CardDescription>Vendor bills, prototyping materials, software tools, and contractor payouts</CardDescription>
          </div>
          {canEdit && (
            <Button
              size="sm"
              onClick={() => setShowAdd(!showAdd)}
              className="h-8 text-xs font-semibold bg-primary hover:bg-primary/90 text-primary-foreground flex items-center gap-1.5 shadow-sm"
            >
              <Plus className="h-3.5 w-3.5" /> Log Expense
            </Button>
          )}
        </CardHeader>

        {/* Add Expense Form Drawer */}
        {showAdd && (
          <CardContent className="pt-0 pb-4 border-b border-slate-800 bg-slate-950/40">
            <div className="space-y-3 p-4 rounded-xl bg-slate-950/80 border border-slate-800">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="space-y-1">
                  <Label className="text-[11px]">Expense Category *</Label>
                  <select
                    value={category}
                    onChange={e => setCategory(e.target.value)}
                    className="w-full h-8 rounded-lg border border-slate-700 bg-slate-900 px-2.5 text-xs shadow-sm"
                  >
                    <option value="SOFTWARE">Software / SaaS</option>
                    <option value="CONTRACTOR">Contractor / Freelancer</option>
                    <option value="VENDOR">Vendor / 3D Prototyping</option>
                    <option value="TRAVEL">Client Travel / Meetings</option>
                    <option value="PRINTING">CMF Material / Printing</option>
                    <option value="SUBSCRIPTIONS">Asset Subscriptions</option>
                    <option value="OTHER">Other Studio Cost</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <Label className="text-[11px]">Currency</Label>
                  <select
                    value={currency}
                    onChange={e => setCurrency(e.target.value as CurrencyCode)}
                    className="w-full h-8 rounded-lg border border-slate-700 bg-slate-900 px-2.5 text-xs font-mono font-bold"
                  >
                    <option value="INR">INR (₹)</option>
                    <option value="USD">USD ($ - @₹87.5)</option>
                    <option value="EUR">EUR (€ - @₹95.0)</option>
                    <option value="GBP">GBP (£ - @₹112.0)</option>
                    <option value="AED">AED (Dirham - @₹23.8)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <Label className="text-[11px]">Amount *</Label>
                  <Input
                    type="number"
                    placeholder="0.00"
                    value={amount}
                    onChange={e => setAmount(e.target.value)}
                    className="h-8 text-xs font-mono bg-slate-900"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-[11px]">Expense Date *</Label>
                  <Input
                    type="date"
                    value={expenseDate}
                    onChange={e => setExpenseDate(e.target.value)}
                    className="h-8 text-xs bg-slate-900 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <Label className="text-[11px]">Vendor Name</Label>
                  <Input
                    placeholder="e.g. Shapeways 3D / Figma"
                    value={vendor}
                    onChange={e => setVendor(e.target.value)}
                    className="h-8 text-xs bg-slate-900"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-[11px]">Description / Purpose</Label>
                  <Input
                    placeholder="e.g. CNC Aluminium SLA Enclosure sample"
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    className="h-8 text-xs bg-slate-900"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-[11px]">Receipt Document Link / File URL</Label>
                  <Input
                    placeholder="https://drive.google.com/... or receipt URL"
                    value={receiptUrl}
                    onChange={e => setReceiptUrl(e.target.value)}
                    className="h-8 text-xs bg-slate-900"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-800/80">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowAdd(false)}
                  className="h-8 text-xs text-muted-foreground"
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={handleAddExpense}
                  disabled={isSubmitting}
                  className="h-8 text-xs font-semibold bg-primary hover:bg-primary/90 text-primary-foreground"
                >
                  {isSubmitting ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : null}
                  Save Expense &amp; Receipt
                </Button>
              </div>
            </div>
          </CardContent>
        )}

        {/* Table Content */}
        <CardContent className="p-0">
          {expenses.length === 0 ? (
            <p className="text-center py-10 text-xs text-muted-foreground">
              No project expenses recorded yet. Click &quot;Log Expense&quot; above.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-950/40 text-muted-foreground">
                    <th className="px-4 py-3 text-left font-medium">Date</th>
                    <th className="px-4 py-3 text-left font-medium">Category</th>
                    <th className="px-4 py-3 text-left font-medium">Vendor</th>
                    <th className="px-4 py-3 text-left font-medium">Description</th>
                    <th className="px-4 py-3 text-left font-medium">Receipt</th>
                    <th className="px-4 py-3 text-right font-medium">Cost (INR)</th>
                    {canEdit && <th className="px-4 py-3 text-right font-medium">Action</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {expenses.map(exp => (
                    <tr key={exp.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="px-4 py-3 text-muted-foreground font-mono whitespace-nowrap">
                        {new Date(exp.expense_date).toLocaleDateString("en-IN")}
                      </td>
                      <td className="px-4 py-3">
                        <span className={cn("px-2 py-0.5 rounded-full text-[10px] font-semibold border", categoryColors[exp.category] || categoryColors.OTHER)}>
                          {exp.category}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-semibold text-foreground">{exp.vendor || "—"}</td>
                      <td className="px-4 py-3 text-muted-foreground max-w-[200px] truncate">{exp.description || "—"}</td>
                      <td className="px-4 py-3">
                        {exp.receipt_url ? (
                          <a
                            href={exp.receipt_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[10px] text-primary hover:underline"
                          >
                            <ExternalLink className="h-3 w-3" /> View Receipt
                          </a>
                        ) : (
                          <span className="text-muted-foreground text-[10px]">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-foreground">
                        {formatINR(exp.amount)}
                      </td>
                      {canEdit && (
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleDelete(exp.id)}
                            className="p-1 rounded hover:bg-destructive/20 text-muted-foreground hover:text-destructive transition-colors"
                            title="Delete Expense"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={!!pendingDeleteId}
        onOpenChange={(open) => !open && setPendingDeleteId(null)}
        title="Delete expense?"
        description="This will permanently remove this expense record from the project ledger."
        onConfirm={confirmDeleteExpense}
      />
    </div>
  )
}
