"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { toast } from "sonner"
import { formatINR } from "@/lib/pricing"
import { Package, Plus, Printer, CheckCircle2, Clock, Truck, Layers, Trash2 } from "lucide-react"
import { cn } from "@/lib/utils"

export interface PurchaseOrder {
  id: string
  project_id: string
  po_number: string
  vendor_name: string
  vendor_email: string | null
  vendor_phone: string | null
  description: string
  category: string
  amount: number
  currency: string
  status: string
  delivery_date: string | null
  items_json: any
  created_at: string
}

interface PurchaseOrderClientProps {
  projectId: string
  projectName: string
  initialPOs: PurchaseOrder[]
  role: string
}

export function PurchaseOrderClient({
  projectId,
  projectName,
  initialPOs,
  role,
}: PurchaseOrderClientProps) {
  const router = useRouter()
  const canEdit = ["DIRECTOR", "PM"].includes(role)

  const [pos, setPOs] = useState<PurchaseOrder[]>(initialPOs)
  const [showAddForm, setShowAddForm] = useState(false)
  const [vendorName, setVendorName] = useState("")
  const [vendorEmail, setVendorEmail] = useState("")
  const [category, setCategory] = useState("PROTOTYPE")
  const [description, setDescription] = useState("")
  const [amount, setAmount] = useState("")
  const [deliveryDate, setDeliveryDate] = useState("")
  const [currency, setCurrency] = useState("INR")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [activeTab, setActiveTab] = useState("ALL")
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null)

  const [prevInitialPOs, setPrevInitialPOs] = useState(initialPOs)
  if (prevInitialPOs !== initialPOs) {
    setPrevInitialPOs(initialPOs)
    setPOs(initialPOs)
  }

  const handleCreatePO = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!vendorName.trim() || !amount) return
    setIsSubmitting(true)

    try {
      const res = await fetch("/api/purchase-orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          vendorName: vendorName.trim(),
          vendorEmail: vendorEmail.trim() || null,
          category,
          description: description.trim(),
          amount: parseFloat(amount),
          currency,
          deliveryDate: deliveryDate || null,
        }),
      })

      if (res.ok) {
        const created = await res.json()
        setPOs([created, ...pos])
        setShowAddForm(false)
        setVendorName("")
        setVendorEmail("")
        setDescription("")
        setAmount("")
        router.refresh()
      }
    } catch (err) {
      console.error("Failed to create PO", err)
    } finally {
      setIsSubmitting(false)
    }
  }

  const updateStatus = async (id: string, status: string) => {
    setPOs(prev => prev.map(p => p.id === id ? { ...p, status } : p))
    await fetch(`/api/purchase-orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    })
  }

  const deletePO = (id: string) => {
    setPendingDeleteId(id)
  }

  const confirmDeletePO = async () => {
    if (!pendingDeleteId) return
    const id = pendingDeleteId
    const res = await fetch(`/api/purchase-orders/${id}`, { method: "DELETE" })
    if (!res.ok) {
      toast.error("Failed to delete purchase order")
      return
    }
    setPOs(prev => prev.filter(p => p.id !== id))
    toast.success("Purchase order deleted")
  }

  const totalCommitted = pos.filter(p => p.status !== "CANCELLED").reduce((s, p) => s + Number(p.amount), 0)
  const deliveredCount = pos.filter(p => ["DELIVERED", "PAID"].includes(p.status)).length

  const filteredPOs = activeTab === "ALL" ? pos : pos.filter(p => p.category === activeTab)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Vendor & Prototype Procurement</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Manage fabricator POs, 3D printing orders, CMF materials, and physical samples
          </p>
        </div>

        {canEdit && (
          <Button onClick={() => setShowAddForm(prev => !prev)} className="flex items-center gap-1.5 self-start">
            <Plus className="h-4 w-4" />
            Issue Purchase Order
          </Button>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="glass border-border/40">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground font-medium">Total Orders Issued</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono text-foreground">{pos.length}</div>
          </CardContent>
        </Card>

        <Card className="glass border-border/40">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground font-medium">Committed Spend</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono text-primary">
              {formatINR(totalCommitted)}
            </div>
          </CardContent>
        </Card>

        <Card className="glass border-border/40">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground font-medium">Completed / Delivered</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono text-[hsl(142_71%_45%)]">{deliveredCount}</div>
          </CardContent>
        </Card>

        <Card className="glass border-border/40">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground font-medium">In Production</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono text-[hsl(38_92%_50%)]">
              {pos.filter(p => ["ISSUED", "IN_PRODUCTION"].includes(p.status)).length}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Add PO Modal */}
      {showAddForm && (
        <Card className="border-primary/40 bg-card/90 shadow-xl animate-in fade-in duration-200">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Package className="h-4 w-4 text-primary" />
              Generate Vendor Purchase Order (PO)
            </CardTitle>
            <CardDescription>Issue an official procurement PO for prototypes, tooling, or CMF materials</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreatePO} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="vendorName">Vendor / Fabricator Name *</Label>
                  <Input
                    id="vendorName"
                    placeholder="e.g. ProtoLabs Pune / 3D Kraft"
                    value={vendorName}
                    onChange={e => setVendorName(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="category">Procurement Category</Label>
                  <select
                    id="category"
                    value={category}
                    onChange={e => setCategory(e.target.value)}
                    className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
                  >
                    <option value="PROTOTYPE">Physical 3D Prototype</option>
                    <option value="3D_PRINT">3D Printing (SLA / SLS / FDM)</option>
                    <option value="CNC_FABRICATION">CNC Machining / Sheet Metal</option>
                    <option value="CMF_MATERIAL">CMF Swatches & Material Samples</option>
                    <option value="PRINT_PROOF">Print Proofing & Packaging Box</option>
                    <option value="TOOLING">Tooling & Moulding</option>
                    <option value="OTHER">Other Vendor Cost</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="amount">PO Value *</Label>
                  <div className="flex gap-2">
                    <select
                      value={currency}
                      onChange={e => setCurrency(e.target.value)}
                      className="w-20 h-9 rounded-md border border-input bg-background px-2 py-1 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring shrink-0 font-bold"
                    >
                      <option value="INR">INR (₹)</option>
                      <option value="USD">USD ($)</option>
                      <option value="EUR">EUR (€)</option>
                      <option value="GBP">GBP (£)</option>
                      <option value="AED">AED</option>
                    </select>
                    <Input
                      id="amount"
                      type="number"
                      placeholder="Amount"
                      value={amount}
                      onChange={e => setAmount(e.target.value)}
                      className="flex-1"
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="vendorEmail">Vendor Email (for PO dispatch)</Label>
                  <Input
                    id="vendorEmail"
                    type="email"
                    placeholder="sales@protolabs.in"
                    value={vendorEmail}
                    onChange={e => setVendorEmail(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="deliveryDate">Target Delivery Date</Label>
                  <Input
                    id="deliveryDate"
                    type="date"
                    value={deliveryDate}
                    onChange={e => setDeliveryDate(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="description">Scope / Technical Specifications</Label>
                <Input
                  id="description"
                  placeholder="e.g. 5x ABS casing CNC milled, matte sandblasted finish (RAL 9005 black)"
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="ghost" onClick={() => setShowAddForm(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? "Generating..." : "Generate Purchase Order"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-1.5">
        {["ALL", "PROTOTYPE", "3D_PRINT", "CNC_FABRICATION", "CMF_MATERIAL", "PRINT_PROOF"].map(cat => (
          <button
            key={cat}
            onClick={() => setActiveTab(cat)}
            className={cn(
              "px-3 py-1 rounded-full text-xs font-semibold transition-colors",
              activeTab === cat
                ? "bg-primary text-primary-foreground"
                : "bg-muted/40 hover:bg-muted text-muted-foreground"
            )}
          >
            {cat.replace(/_/g, " ")}
          </button>
        ))}
      </div>

      {/* Purchase Orders Table */}
      <Card>
        <CardContent className="p-0">
          {filteredPOs.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              <Package className="h-8 w-8 mx-auto mb-2 opacity-50" />
              No purchase orders found for this category.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/50 bg-muted/20">
                    <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">PO Number</th>
                    <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Vendor</th>
                    <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Category</th>
                    <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Specs / Notes</th>
                    <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Est. Delivery</th>
                    <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Status</th>
                    <th className="text-right px-4 py-2.5 font-medium text-muted-foreground">Amount</th>
                    {canEdit && <th className="text-right px-4 py-2.5 font-medium text-muted-foreground">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/30">
                  {filteredPOs.map(po => {
                    const isDelivered = ["DELIVERED", "PAID"].includes(po.status)
                    const isProd = po.status === "IN_PRODUCTION"

                    return (
                      <tr key={po.id} className="hover:bg-muted/10 transition-colors">
                        <td className="px-4 py-3 font-mono font-bold text-xs text-primary">
                          {po.po_number}
                        </td>
                        <td className="px-4 py-3 font-medium">
                          {po.vendor_name}
                          {po.vendor_email && (
                            <span className="block text-[11px] text-muted-foreground">{po.vendor_email}</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <Badge variant="secondary" className="text-[10px]">
                            {po.category.replace(/_/g, " ")}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground max-w-xs truncate">
                          {po.description || "—"}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                          {po.delivery_date || "—"}
                        </td>
                        <td className="px-4 py-3">
                          <Badge
                            variant={isDelivered ? "success" : isProd ? "warning" : "info"}
                            className="text-[10px]"
                          >
                            {po.status.replace(/_/g, " ")}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-bold text-foreground">
                          {po.currency === "INR" ? formatINR(Number(po.amount)) : `${po.currency} ${Number(po.amount).toLocaleString()}`}
                        </td>
                        {canEdit && (
                          <td className="px-4 py-3 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {po.status === "ISSUED" && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => updateStatus(po.id, "IN_PRODUCTION")}
                                  className="h-7 px-2 text-xs text-amber-400 hover:text-amber-300"
                                >
                                  Start Prod
                                </Button>
                              )}
                              {po.status === "IN_PRODUCTION" && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => updateStatus(po.id, "DELIVERED")}
                                  className="h-7 px-2 text-xs text-emerald-400 hover:text-emerald-300"
                                >
                                  Delivered
                                </Button>
                              )}
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => deletePO(po.id)}
                                className="h-7 w-7 text-muted-foreground hover:text-destructive"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </td>
                        )}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={!!pendingDeleteId}
        onOpenChange={(open) => !open && setPendingDeleteId(null)}
        title="Delete purchase order?"
        description="This will permanently remove the purchase order from this project."
        onConfirm={confirmDeletePO}
      />
    </div>
  )
}
