"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatINR } from "@/lib/pricing"
import {
  FileText,
  ShieldCheck,
  FolderOpen,
  Plus,
  Trash2,
  ExternalLink,
  ArrowRight,
  ArrowLeft,
  FileCode,
  Sparkles,
} from "lucide-react"
import { DealRecord, VaultDoc } from "@/lib/deals_store"

interface Props {
  deal: DealRecord
  onUpdate: (updated: Partial<DealRecord>) => void
  onNext: () => void
  onBack: () => void
}

export function BdStepSowSopCms({ deal, onUpdate, onNext, onBack }: Props) {
  const [sowScope, setSowScope] = useState(
    `# STATEMENT OF WORK (SOW) & DELIVERABLES
**Client:** ${deal.client_name || "Client Account"}
**Service Line:** ${deal.service_type}
**Quoted Investment:** ${formatINR(deal.target_value)}

## 1. SCOPE OF SERVICES
deMONK Studio shall execute end-to-end design and delivery covering:
- Discovery & Strategic Positioning
- Core Deliverable Execution & Iterative Reviews
- Production Asset & Engineering Handoff

## 2. MILESTONE PAYMENT SCHEDULE
- **Milestone 1 (40%):** Project Kickoff & Advance — ${formatINR(deal.target_value * 0.4)}
- **Milestone 2 (30%):** Alpha Design & Review Approval — ${formatINR(deal.target_value * 0.3)}
- **Milestone 3 (30%):** Final Delivery & Asset Release — ${formatINR(deal.target_value * 0.3)}

## 3. INTELLECTUAL PROPERTY & OWNERSHIP
All final deliverables, source design files, and trademarks shall transfer to the Client upon 100% full settlement of all milestone invoices.

## 4. REVISION GOVERNANCE
Up to three (3) iterative feedback rounds are included per milestone. Additional requests shall be routed via formal Change Orders.`
  )

  const [sopMarkdown, setSopMarkdown] = useState(
    deal.sop_markdown ||
      `## deMONK Studio Delivery Standard Operating Procedure (SOP)
1. **Weekly Demo Cadence:** Every Thursday at 4:00 PM IST via Google Meet.
2. **Asynchronous Feedback:** Client shall pin comments directly in Figma / Google Drive within 48 hours of demo.
3. **Emergency Escalation:** Direct WhatsApp channel with Studio Director (Pratik Jagtap).
4. **Handoff Protocol:** Production Figma Tokens, dimensioned 2D drawings, and high-res assets delivered via Google Drive.`
  )

  const [vaultDocs, setVaultDocs] = useState<VaultDoc[]>(deal.vault_documents || [])
  const [newDocTitle, setNewDocTitle] = useState("")
  const [newDocType, setNewDocType] = useState<VaultDoc["type"]>("NDA")
  const [newDocUrl, setNewDocUrl] = useState("")

  const handleAddVaultDoc = () => {
    if (!newDocTitle.trim() || !newDocUrl.trim()) return
    const doc: VaultDoc = {
      title: newDocTitle.trim(),
      type: newDocType,
      url: newDocUrl.trim(),
      created_at: new Date().toISOString(),
    }
    setVaultDocs([...vaultDocs, doc])
    setNewDocTitle("")
    setNewDocUrl("")
  }

  const handleRemoveVaultDoc = (idx: number) => {
    setVaultDocs(vaultDocs.filter((_, i) => i !== idx))
  }

  const handleSaveAndContinue = () => {
    onUpdate({
      sop_markdown: sopMarkdown,
      vault_documents: vaultDocs,
      deal_stage: "SENT_FOR_SIGNATURE",
    })
    onNext()
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-slate-900 border border-slate-700/80 shadow-md">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-6 w-6 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-xs">4</span>
            <h2 className="text-lg font-bold text-foreground">SOW, Kickoff SOP &amp; Document Vault CMS</h2>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Review legal agreement terms, configure client delivery SOP, and attach supporting NDA or pitch assets.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/40">
            {vaultDocs.length} VAULT ATTACHMENTS
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Tabs for SOW, SOP, and Document Vault */}
        <div className="lg:col-span-2 space-y-4">
          <Tabs defaultValue="sow" className="space-y-4">
            <TabsList className="bg-slate-900 border border-slate-800">
              <TabsTrigger value="sow" className="flex items-center gap-1.5 text-xs">
                <FileText className="h-3.5 w-3.5 text-primary" /> SOW Statement of Work
              </TabsTrigger>
              <TabsTrigger value="sop" className="flex items-center gap-1.5 text-xs">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" /> Kickoff SOP Guidelines
              </TabsTrigger>
              <TabsTrigger value="vault" className="flex items-center gap-1.5 text-xs">
                <FolderOpen className="h-3.5 w-3.5 text-blue-400" /> Supporting Document Vault ({vaultDocs.length})
              </TabsTrigger>
            </TabsList>

            {/* TAB 1: SOW */}
            <TabsContent value="sow">
              <Card className="border-slate-800 bg-slate-900/60 shadow-lg">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold">Statement of Work (CMS Markdown)</CardTitle>
                  <CardDescription>Legal agreement terms, IP transfer clause, and 40/30/30 milestone schedule</CardDescription>
                </CardHeader>
                <CardContent>
                  <textarea
                    rows={14}
                    value={sowScope}
                    onChange={e => setSowScope(e.target.value)}
                    className="w-full text-xs rounded-xl border border-input bg-slate-950/80 p-4 font-mono leading-relaxed focus:ring-1 focus:ring-primary resize-none text-slate-200"
                  />
                </CardContent>
              </Card>
            </TabsContent>

            {/* TAB 2: SOP */}
            <TabsContent value="sop">
              <Card className="border-slate-800 bg-slate-900/60 shadow-lg">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold">Client Standard Operating Procedure (SOP)</CardTitle>
                  <CardDescription>Studio delivery rules, demo schedules, and feedback protocols</CardDescription>
                </CardHeader>
                <CardContent>
                  <textarea
                    rows={14}
                    value={sopMarkdown}
                    onChange={e => setSopMarkdown(e.target.value)}
                    className="w-full text-xs rounded-xl border border-input bg-slate-950/80 p-4 font-mono leading-relaxed focus:ring-1 focus:ring-primary resize-none text-slate-200"
                  />
                </CardContent>
              </Card>
            </TabsContent>

            {/* TAB 3: Vault */}
            <TabsContent value="vault" className="space-y-4">
              <Card className="border-slate-800 bg-slate-900/60 shadow-lg">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold">Attach Supporting Deal Documents</CardTitle>
                  <CardDescription>NDAs, pitch decks, Figma links, technical CAD specs</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Add document form */}
                  <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <div className="space-y-1">
                        <Label className="text-[10px]">Document Title *</Label>
                        <Input
                          placeholder="e.g. Mutual NDA / Pitch Deck"
                          value={newDocTitle}
                          onChange={e => setNewDocTitle(e.target.value)}
                          className="h-8 text-xs bg-slate-900"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[10px]">Category</Label>
                        <select
                          value={newDocType}
                          onChange={e => setNewDocType(e.target.value as any)}
                          className="w-full h-8 rounded-lg border border-input bg-slate-900 px-2 text-xs shadow-sm"
                        >
                          <option value="NDA">Mutual NDA</option>
                          <option value="PITCH_DECK">Pitch Deck / Discovery</option>
                          <option value="CAD_SPEC">Technical / CAD Spec</option>
                          <option value="REFERENCE">Benchmark Reference</option>
                          <option value="PURCHASE_ORDER">Purchase Order</option>
                        </select>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[10px]">File URL / Drive Link *</Label>
                        <Input
                          placeholder="https://drive.google.com/..."
                          value={newDocUrl}
                          onChange={e => setNewDocUrl(e.target.value)}
                          className="h-8 text-xs bg-slate-900"
                        />
                      </div>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleAddVaultDoc}
                      className="w-full bg-slate-800 hover:bg-slate-700 text-foreground text-xs font-semibold"
                    >
                      <Plus className="h-3.5 w-3.5 mr-1" /> Save Document into Vault
                    </Button>
                  </div>

                  {/* Documents List */}
                  <div className="space-y-2">
                    {vaultDocs.length === 0 ? (
                      <p className="text-xs text-muted-foreground text-center py-6">
                        No additional documents attached yet.
                      </p>
                    ) : (
                      vaultDocs.map((doc, idx) => (
                        <div
                          key={idx}
                          className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="flex items-center gap-2 truncate">
                            <Badge className="bg-primary/20 text-primary border-primary/30 text-[10px]">
                              {doc.type}
                            </Badge>
                            <span className="font-semibold text-foreground truncate">{doc.title}</span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <a
                              href={doc.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1 rounded-lg hover:bg-slate-800 text-muted-foreground hover:text-foreground"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                            <button
                              type="button"
                              onClick={() => handleRemoveVaultDoc(idx)}
                              className="p-1 rounded-lg hover:bg-destructive/20 text-muted-foreground hover:text-destructive"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        {/* Right Col: Summary & Continue */}
        <div className="space-y-4">
          <Card className="border-slate-800 bg-slate-900/90 shadow-xl">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                <ShieldCheck className="h-4 w-4 text-emerald-400" /> Agreement Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-800 space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Contract Total:</span>
                  <span className="font-mono font-bold text-primary">{formatINR(deal.target_value)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Advance (40%):</span>
                  <span className="font-mono text-emerald-400">{formatINR(deal.target_value * 0.4)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Revision Rounds:</span>
                  <span className="font-mono font-semibold">3 Included</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Jurisdiction:</span>
                  <span className="text-foreground">Pune, MH</span>
                </div>
              </div>

              <div className="flex flex-col gap-2 pt-2 border-t border-border/30">
                <Button
                  onClick={handleSaveAndContinue}
                  className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold flex items-center justify-center gap-2 shadow-md"
                >
                  Proceed to Execution &amp; Sign <ArrowRight className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="sm" onClick={onBack} className="text-muted-foreground">
                  <ArrowLeft className="h-3.5 w-3.5 mr-1.5" /> Back to Scoping
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
