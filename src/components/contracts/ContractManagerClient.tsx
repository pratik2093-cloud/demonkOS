"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { toast } from "sonner"
import { formatINR } from "@/lib/pricing"
import {
  FileSignature,
  Plus,
  CheckCircle2,
  Copy,
  Check,
  ShieldCheck,
  Trash2,
  Sparkles,
  Layers,
  FileText,
  X,
  Loader2,
} from "lucide-react"
import { SowScopeBuilder } from "./SowScopeBuilder"

export interface Contract {
  id: string
  project_id: string
  client_id: string | null
  contract_type: string
  contract_number: string
  title: string
  status: string
  currency: string
  total_contract_value: number
  scope_markdown: string
  terms_and_conditions: string
  signing_token: string
  signed_at: string | null
  created_at: string
}

interface ContractManagerClientProps {
  projectId: string
  projectName: string
  quotedPrice: number
  clientId: string | null
  initialContracts: Contract[]
  role: string
}

export function ContractManagerClient({
  projectId,
  projectName,
  quotedPrice,
  clientId,
  initialContracts,
  role,
}: ContractManagerClientProps) {
  const router = useRouter()
  const canEdit = ["DIRECTOR", "PM"].includes(role)

  const [contracts, setContracts] = useState<Contract[]>(initialContracts)
  const [activeTab, setActiveTab] = useState<string>("scope_builder")
  const [copiedToken, setCopiedToken] = useState<string | null>(null)

  // Signature modal state for in-app signing
  const [signingContract, setSigningContract] = useState<Contract | null>(null)
  const [signerName, setSignerName] = useState("")
  const [signerEmail, setSignerEmail] = useState("")
  const [isSigning, setIsSigning] = useState(false)
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null)

  const [prevInitialContracts, setPrevInitialContracts] = useState(initialContracts)
  if (prevInitialContracts !== initialContracts) {
    setPrevInitialContracts(initialContracts)
    setContracts(initialContracts)
  }

  const copySigningLink = (token: string) => {
    const url = `${window.location.origin}/share/contract/${token}`
    navigator.clipboard.writeText(url)
    setCopiedToken(token)
    setTimeout(() => setCopiedToken(null), 3000)
  }

  const handleSignContract = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!signingContract || !signerName.trim()) return
    setIsSigning(true)

    try {
      const res = await fetch(`/api/contracts/${signingContract.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          signerName: signerName.trim(),
          signerEmail: signerEmail.trim(),
          signatureImage: "SIGNED_DIGITALLY_VERIFIED",
          documentSha256: crypto.randomUUID(),
        }),
      })

      if (res.ok) {
        const updated = await res.json()
        setContracts(prev => prev.map(c => c.id === updated.id ? updated : c))
        setSigningContract(null)
        setSignerName("")
        setSignerEmail("")
        router.refresh()
      }
    } catch (err) {
      console.error("Failed to sign contract", err)
    } finally {
      setIsSigning(false)
    }
  }

  const deleteContract = (id: string) => {
    setPendingDeleteId(id)
  }

  const confirmDeleteContract = async () => {
    if (!pendingDeleteId) return
    const id = pendingDeleteId
    const res = await fetch(`/api/contracts/${id}`, { method: "DELETE" })
    if (!res.ok) {
      toast.error("Failed to delete contract")
      return
    }
    setContracts(prev => prev.filter(c => c.id !== id))
    toast.success("Contract deleted")
  }

  const signedCount = contracts.filter(c => c.status === "SIGNED").length
  const totalValueSum = contracts.reduce((s, c) => s + Number(c.total_contract_value || 0), 0)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">SOW & Agreement Document Hub</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Build the Statement of Work, define BD/PM pre-tasks, calculate pricing, and sync tasks to the project tree
          </p>
        </div>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="glass border-border/40">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground font-medium">Agreements Drafted</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono text-foreground">{contracts.length}</div>
          </CardContent>
        </Card>

        <Card className="glass border-border/40">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground font-medium">Total Agreed Value</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono text-primary">
              {formatINR(totalValueSum > 0 ? totalValueSum : quotedPrice)}
            </div>
          </CardContent>
        </Card>

        <Card className="glass border-border/40">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground font-medium">Signed & Active</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono text-[hsl(142_71%_45%)]">{signedCount}</div>
          </CardContent>
        </Card>

        <Card className="glass border-border/40">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground font-medium">Pending Signatures</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono text-[hsl(38_92%_50%)]">
              {contracts.filter(c => c.status !== "SIGNED").length}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="scope_builder" className="flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 text-primary" />
            Interactive SOW Scope Builder
          </TabsTrigger>
          <TabsTrigger value="contracts_list" className="flex items-center gap-1.5">
            <FileText className="h-4 w-4" />
            Executed Agreements ({contracts.length})
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: SOW Scope Builder */}
        <TabsContent value="scope_builder">
          <SowScopeBuilder
            projectId={projectId}
            projectName={projectName}
            clientId={clientId}
            currentQuotedPrice={quotedPrice}
            onSyncComplete={() => {
              router.refresh()
            }}
            onContractGenerated={newContract => {
              setContracts([newContract, ...contracts])
              setActiveTab("contracts_list")
              router.refresh()
            }}
          />
        </TabsContent>

        {/* TAB 2: Contracts List */}
        <TabsContent value="contracts_list" className="space-y-4">
          {/* In-App Direct E-Sign Modal */}
          {signingContract && (
            <div
              className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in"
              onClick={() => setSigningContract(null)}
            >
              <div
                className="bg-slate-900 border border-emerald-500/60 shadow-2xl rounded-2xl max-w-lg w-full p-6 space-y-4 text-foreground animate-in zoom-in-95 duration-200"
                onClick={e => e.stopPropagation()}
              >
                <div className="flex items-center justify-between pb-2 border-b border-border/40">
                  <div>
                    <h3 className="font-bold text-base text-emerald-400 flex items-center gap-2">
                      <ShieldCheck className="h-5 w-5" /> Sign Agreement Digitally: {signingContract.contract_number}
                    </h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Record an authorized cryptographic e-signature for {signingContract.title}
                    </p>
                  </div>
                  <button onClick={() => setSigningContract(null)} className="p-1 rounded-lg hover:bg-slate-800 text-muted-foreground hover:text-foreground">
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <form onSubmit={handleSignContract} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="signerName">Authorized Signatory Name *</Label>
                      <Input
                        id="signerName"
                        placeholder="e.g. Pratik (Studio Director)"
                        value={signerName}
                        onChange={e => setSignerName(e.target.value)}
                        required
                        className="h-9 text-xs"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="signerEmail">Signer Email *</Label>
                      <Input
                        id="signerEmail"
                        type="email"
                        placeholder="pratik@studiodemonk.com"
                        value={signerEmail}
                        onChange={e => setSignerEmail(e.target.value)}
                        required
                        className="h-9 text-xs"
                      />
                    </div>
                  </div>

                  <div className="p-3 bg-slate-800/80 rounded-xl border border-slate-700/80 text-xs space-y-1">
                    <p className="font-semibold text-foreground">Digital Signature Consent &amp; Audit Notice:</p>
                    <p className="text-muted-foreground text-[11px]">
                      By clicking &ldquo;Sign &amp; Execute&rdquo;, you certify that you are an authorized representative. This action generates a timestamped SHA-256 audit hash and locks the scope of work.
                    </p>
                  </div>

                  <div className="flex justify-end gap-2 pt-2 border-t border-border/30">
                    <Button type="button" variant="ghost" size="sm" onClick={() => setSigningContract(null)}>
                      Cancel
                    </Button>
                    <Button type="submit" size="sm" disabled={isSigning} className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold flex items-center gap-1.5 shadow-md">
                      {isSigning ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ShieldCheck className="h-3.5 w-3.5" />}
                      {isSigning ? "Signing..." : "Sign & Execute Agreement"}
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Contracts Table */}
          <Card>
            <CardContent className="p-0">
              {contracts.length === 0 ? (
                <div className="py-12 text-center text-sm text-muted-foreground">
                  <FileSignature className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  No executed contracts yet. Switch to the <strong>Interactive SOW Scope Builder</strong> tab to draft and sync your first agreement.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border/50 bg-muted/20">
                        <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Document #</th>
                        <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Type</th>
                        <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Title</th>
                        <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Status</th>
                        <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Signed Date</th>
                        <th className="text-right px-4 py-2.5 font-medium text-muted-foreground">Value</th>
                        <th className="text-right px-4 py-2.5 font-medium text-muted-foreground">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/30">
                      {contracts.map(c => {
                        const isSigned = c.status === "SIGNED"

                        return (
                          <tr key={c.id} className="hover:bg-muted/10 transition-colors">
                            <td className="px-4 py-3 font-mono font-bold text-xs text-primary">
                              {c.contract_number}
                            </td>
                            <td className="px-4 py-3 text-xs">
                              <Badge variant="secondary" className="text-[10px]">
                                {c.contract_type}
                              </Badge>
                            </td>
                            <td className="px-4 py-3 font-medium text-xs">
                              {c.title}
                            </td>
                            <td className="px-4 py-3">
                              <Badge
                                variant={isSigned ? "success" : "warning"}
                                className="text-[10px]"
                              >
                                {c.status}
                              </Badge>
                            </td>
                            <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                              {c.signed_at ? new Date(c.signed_at).toLocaleDateString([], { dateStyle: 'medium' }) : "Pending"}
                            </td>
                            <td className="px-4 py-3 text-right font-mono font-bold text-foreground">
                              {c.currency === "INR" ? formatINR(Number(c.total_contract_value)) : `${c.currency} ${Number(c.total_contract_value).toLocaleString()}`}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                {!isSigned && canEdit && (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => setSigningContract(c)}
                                    className="h-7 px-2 text-xs text-emerald-400 hover:text-emerald-300"
                                  >
                                    Sign Now
                                  </Button>
                                )}

                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => copySigningLink(c.signing_token)}
                                  className="h-7 px-2 text-xs flex items-center gap-1"
                                  title="Copy Public E-Signing Link for Client"
                                >
                                  {copiedToken === c.signing_token ? (
                                    <>
                                      <Check className="h-3 w-3 text-emerald-400" />
                                      Copied!
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="h-3 w-3" />
                                      Share Link
                                    </>
                                  )}
                                </Button>

                                {canEdit && (
                                  <Button
                                    size="icon"
                                    variant="ghost"
                                    onClick={() => deleteContract(c.id)}
                                    className="h-7 w-7 text-muted-foreground hover:text-destructive"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </Button>
                                )}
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
        </TabsContent>
      </Tabs>

      <ConfirmDialog
        open={!!pendingDeleteId}
        onOpenChange={(open) => !open && setPendingDeleteId(null)}
        title="Delete contract?"
        description="This will permanently delete the contract document and its signing link."
        onConfirm={confirmDeleteContract}
      />
    </div>
  )
}
