"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { toast } from "sonner"
import {
  DEFAULT_LEGAL_CLAUSES,
  LegalClause,
  getVaultClauses,
} from "@/lib/vault_store"
import {
  ShieldCheck,
  Search,
  Plus,
  Copy,
  Check,
  FileText,
  Trash2,
  Lock,
  Sparkles,
  X,
  Loader2,
} from "lucide-react"

const CATEGORIES = [
  { key: "ALL", label: "All Clauses" },
  { key: "IP_RIGHTS", label: "IP & Ownership" },
  { key: "PAYMENT_TERMS", label: "Payment & Net-15" },
  { key: "REVISIONS", label: "Revision Cap (3x)" },
  { key: "CONFIDENTIALITY", label: "NDA & Secrecy" },
  { key: "TERMINATION", label: "Kill Fee & Exit" },
]

export function LegalClauseCms() {
  const [clauses, setClauses] = useState<LegalClause[]>(DEFAULT_LEGAL_CLAUSES)
  const [activeCategory, setActiveCategory] = useState("ALL")
  const [searchQuery, setSearchQuery] = useState("")
  const [copiedId, setCopiedId] = useState<string | null>(null)

  // Add clause modal state
  const [isAddOpen, setIsAddOpen] = useState(false)
  const [title, setTitle] = useState("")
  const [category, setCategory] = useState<LegalClause["category"]>("IP_RIGHTS")
  const [version, setVersion] = useState("v1.0")
  const [content, setContent] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null)

  const filteredClauses = clauses.filter(c => {
    const matchCat = activeCategory === "ALL" || c.category === activeCategory
    const matchQuery =
      c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.content.toLowerCase().includes(searchQuery.toLowerCase())
    return matchCat && matchQuery
  })

  const handleCopyClause = (clause: LegalClause) => {
    navigator.clipboard.writeText(`### ${clause.title} (${clause.version})\n${clause.content}`)
    setCopiedId(clause.id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const handleCreateClause = async () => {
    if (!title.trim() || !content.trim()) return
    setIsSubmitting(true)

    try {
      const res = await fetch("/api/vault/clauses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          category,
          version: version.trim() || "v1.0",
          content: content.trim(),
          author: "Studio Director",
          isStandard: false,
        }),
      })

      if (res.ok) {
        const created = await res.json()
        setClauses([created, ...clauses])
        setIsAddOpen(false)
        setTitle("")
        setContent("")
      }
    } catch (err) {
      console.error("Failed to add clause:", err)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteClause = (id: string) => {
    setPendingDeleteId(id)
  }

  const confirmDeleteClause = async () => {
    if (!pendingDeleteId) return
    const id = pendingDeleteId
    const res = await fetch(`/api/vault/clauses/${id}`, { method: "DELETE" })
    if (!res.ok) {
      toast.error("Failed to delete legal clause")
      return
    }
    setClauses(prev => prev.filter(c => c.id !== id))
    toast.success("Legal clause deleted")
  }

  return (
    <div className="space-y-6">
      {/* Top Banner & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-slate-900 border border-slate-700/80 shadow-md">
        <div>
          <h2 className="text-base font-bold text-foreground flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-400" /> Version-Controlled Legal &amp; SOW Clause CMS
          </h2>
          <p className="text-xs text-muted-foreground mt-1">
            Pre-approved contractual terms for Statements of Work, MSAs, and client agreements.
          </p>
        </div>
        <Button
          size="sm"
          onClick={() => setIsAddOpen(true)}
          className="h-8 text-xs font-semibold bg-primary hover:bg-primary/90 text-primary-foreground flex items-center gap-1.5 shadow-sm"
        >
          <Plus className="h-3.5 w-3.5" /> New Legal Clause
        </Button>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 hide-scrollbar">
          {CATEGORIES.map(cat => (
            <button
              key={cat.key}
              type="button"
              onClick={() => setActiveCategory(cat.key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border ${
                activeCategory === cat.key
                  ? "bg-primary text-primary-foreground border-primary shadow-sm"
                  : "bg-slate-900/80 text-muted-foreground border-slate-800 hover:bg-slate-800 hover:text-foreground"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64">
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            placeholder="Search clause keywords..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="pl-9 h-8 text-xs bg-slate-900 border-slate-800"
          />
        </div>
      </div>

      {/* Clauses Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredClauses.map(clause => (
          <Card
            key={clause.id}
            className="border-slate-800 bg-slate-900/70 hover:border-slate-700 transition-all shadow-md flex flex-col justify-between"
          >
            <CardHeader className="pb-2">
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-[10px] text-emerald-400 border-emerald-500/30">
                      {clause.version}
                    </Badge>
                    <Badge variant="secondary" className="text-[10px]">
                      {clause.category}
                    </Badge>
                    {clause.isStandard && (
                      <span className="text-[10px] font-mono text-primary font-bold">Standard Term</span>
                    )}
                  </div>
                  <CardTitle className="text-xs font-bold text-foreground">{clause.title}</CardTitle>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleCopyClause(clause)}
                    className="h-7 px-2 text-[10px] font-semibold bg-slate-800 hover:bg-slate-700 text-foreground border-slate-700"
                  >
                    {copiedId === clause.id ? (
                      <Check className="h-3 w-3 text-emerald-400 mr-1" />
                    ) : (
                      <Copy className="h-3 w-3 mr-1" />
                    )}
                    {copiedId === clause.id ? "Copied" : "Copy Clause"}
                  </Button>
                  {!clause.isStandard && (
                    <button
                      type="button"
                      onClick={() => handleDeleteClause(clause.id)}
                      className="p-1 rounded hover:bg-destructive/20 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-slate-300 font-mono text-[11px] leading-relaxed">
                {clause.content}
              </div>
              <div className="flex items-center justify-between text-[10px] text-muted-foreground pt-1 border-t border-slate-800">
                <span>Author: {clause.author}</span>
                <span>Updated: {clause.updatedAt}</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* ── ADD CLAUSE MODAL ── */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="bg-slate-900 border border-slate-700/90 shadow-2xl rounded-2xl w-full max-w-lg overflow-hidden animate-scale-in">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-400" /> Create Legal Agreement Clause
              </h3>
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-800 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-4 space-y-3 text-xs">
              <div className="space-y-1">
                <Label className="text-[11px]">Clause Title *</Label>
                <Input
                  placeholder="e.g. Force Majeure & Severe Blocker Clause"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  className="h-8 text-xs bg-slate-950"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-[11px]">Category</Label>
                  <select
                    value={category}
                    onChange={e => setCategory(e.target.value as any)}
                    className="w-full h-8 rounded-lg border border-slate-700 bg-slate-950 px-2.5 text-xs shadow-sm"
                  >
                    <option value="IP_RIGHTS">IP & Ownership</option>
                    <option value="PAYMENT_TERMS">Payment & Invoicing</option>
                    <option value="REVISIONS">Revision Governance</option>
                    <option value="CONFIDENTIALITY">Confidentiality & NDA</option>
                    <option value="TERMINATION">Termination & Kill Fee</option>
                    <option value="LIABILITY">Limitation of Liability</option>
                    <option value="DELIVERY">Delivery & Warranty</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px]">Version Tag</Label>
                  <Input
                    placeholder="v1.0"
                    value={version}
                    onChange={e => setVersion(e.target.value)}
                    className="h-8 text-xs bg-slate-950 font-mono"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-[11px]">Legal Clause Text (Markdown) *</Label>
                <textarea
                  rows={6}
                  placeholder="Enter exact contractual clause language..."
                  value={content}
                  onChange={e => setContent(e.target.value)}
                  className="w-full text-xs rounded-xl border border-slate-800 bg-slate-950/90 p-3 font-mono leading-relaxed outline-none resize-none text-slate-200"
                />
              </div>
            </div>

            <div className="p-3 bg-slate-950/60 border-t border-slate-800 flex items-center justify-end gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsAddOpen(false)}
                className="text-xs text-muted-foreground"
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleCreateClause}
                disabled={isSubmitting}
                className="bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold flex items-center gap-1.5 shadow-sm"
              >
                {isSubmitting ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : null}
                Save Clause into Vault
              </Button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!pendingDeleteId}
        onOpenChange={(open) => !open && setPendingDeleteId(null)}
        title="Delete legal clause?"
        description="This will remove the clause from the vault. Existing signed contracts are unaffected."
        onConfirm={confirmDeleteClause}
      />
    </div>
  )
}
