"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { formatINR } from "@/lib/pricing"
import {
  ShieldCheck,
  CheckCircle2,
  Copy,
  Check,
  ExternalLink,
  Zap,
  Loader2,
  ArrowLeft,
  FolderKanban,
  FileSignature,
  Layers,
} from "lucide-react"
import { DealRecord } from "@/lib/deals_store"

interface Props {
  deal: DealRecord
  onUpdate: (updated: Partial<DealRecord>) => void
  onBack: () => void
}

export function BdStepExecuteHandoff({ deal, onUpdate, onBack }: Props) {
  const router = useRouter()
  const [signerName, setSignerName] = useState("Pratik Jagtap")
  const [signerEmail, setSignerEmail] = useState("pratik@studiodemonk.com")
  const [isSigning, setIsSigning] = useState(false)
  const [isSpawning, setIsSpawning] = useState(false)
  const [copied, setCopied] = useState(false)
  const [spawnedProjectId, setSpawnedProjectId] = useState<string | null>(deal.project_id || null)

  const signingToken = deal.signing_token || "token-demo-" + deal.id
  const publicSigningUrl = typeof window !== "undefined" ? `${window.location.origin}/share/contract/${signingToken}` : `/share/contract/${signingToken}`

  const handleCopyLink = () => {
    navigator.clipboard.writeText(publicSigningUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleDirectSign = async () => {
    setIsSigning(true)
    await new Promise(r => setTimeout(r, 600))
    onUpdate({
      deal_stage: "WON_SPAWNED",
    })
    setIsSigning(false)
  }

  const handleSpawnLiveProject = async () => {
    setIsSpawning(true)
    try {
      const res = await fetch(`/api/deals/${deal.id}/spawn`, {
        method: "POST",
      })
      const data = await res.json()
      if (res.ok && data.projectId) {
        setSpawnedProjectId(data.projectId)
        onUpdate({
          project_id: data.projectId,
          deal_stage: "WON_SPAWNED",
        })
        router.refresh()
      }
    } catch (err) {
      console.error("Failed to spawn project:", err)
    } finally {
      setIsSpawning(false)
    }
  }

  const isWon = deal.deal_stage === "WON_SPAWNED" || !!spawnedProjectId

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-slate-900 border border-slate-700/80 shadow-md">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-6 w-6 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-xs">5</span>
            <h2 className="text-lg font-bold text-foreground">Digital Agreement Execution &amp; Project Spawn</h2>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Dispatch public client e-signature link or sign in-studio to spawn the live project task tree.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isWon ? (
            <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/40 text-xs px-3 py-1 font-bold">
              ✅ DEAL WON &amp; PROJECT SPAWNED
            </Badge>
          ) : (
            <Badge className="bg-primary/20 text-primary border-primary/40 text-xs px-3 py-1 font-bold">
              PENDING EXECUTION
            </Badge>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Client E-Sign Link & Direct Studio Signing */}
        <div className="lg:col-span-2 space-y-4">
          {/* Public Portal Link Card */}
          <Card className="border-slate-800 bg-slate-900/60 shadow-lg">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                <ExternalLink className="h-4 w-4 text-primary" /> Public Client E-Sign Portal
              </CardTitle>
              <CardDescription>
                Share this secure, no-login link with the client to review terms and execute digital e-signatures
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-2 p-2 bg-slate-950/80 rounded-xl border border-slate-800">
                <input
                  readOnly
                  value={publicSigningUrl}
                  className="bg-transparent text-xs text-muted-foreground flex-1 outline-none px-2 font-mono truncate"
                />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleCopyLink}
                  className="h-8 text-xs font-semibold shrink-0"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-400 mr-1" /> : <Copy className="h-3.5 w-3.5 mr-1" />}
                  {copied ? "Copied!" : "Copy Link"}
                </Button>
                <a
                  href={publicSigningUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-foreground"
                >
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>
            </CardContent>
          </Card>

          {/* In-Studio Direct Execution */}
          <Card className="border-slate-800 bg-slate-900/60 shadow-lg">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                <ShieldCheck className="h-4 w-4 text-emerald-400" /> Direct In-Studio Signing
              </CardTitle>
              <CardDescription>Execute signature directly as studio director</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">Authorized Signatory Name</Label>
                  <Input
                    value={signerName}
                    onChange={e => setSignerName(e.target.value)}
                    className="h-9 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Corporate Email</Label>
                  <Input
                    type="email"
                    value={signerEmail}
                    onChange={e => setSignerEmail(e.target.value)}
                    className="h-9 text-xs"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <Button
                  size="sm"
                  onClick={handleDirectSign}
                  disabled={isSigning || isWon}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold flex items-center gap-1.5 shadow-md"
                >
                  {isSigning ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileSignature className="h-3.5 w-3.5" />}
                  {isWon ? "Agreement Signed & Sealed" : "Sign & Execute Agreement"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Col: Instant Project Spawner */}
        <div className="space-y-4">
          <Card className="border-primary/50 bg-slate-900/90 shadow-2xl">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2 text-primary">
                <Zap className="h-4 w-4" /> 1-Click Project Spawner
              </CardTitle>
              <CardDescription>Automated studio handoff</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-800 space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Deal Title:</span>
                  <span className="font-semibold text-foreground truncate max-w-[140px]">{deal.title}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Contract Quoted:</span>
                  <span className="font-mono font-bold text-primary">{formatINR(deal.target_value)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Task Tree:</span>
                  <span className="text-emerald-400 font-semibold">13 Stages + BD/PM</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Invoices:</span>
                  <span className="font-mono">40% / 30% / 30%</span>
                </div>
              </div>

              {spawnedProjectId ? (
                <div className="space-y-2">
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 space-y-1">
                    <p className="font-bold flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4" /> Live Project Created!
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Tasks, pre-project stages, milestone invoices, and document vault are live in Supabase.
                    </p>
                  </div>
                  <Link href={`/dashboard/projects/${spawnedProjectId}`}>
                    <Button className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold flex items-center justify-center gap-2 shadow-md">
                      <FolderKanban className="h-4 w-4" /> Open Live Project Workspace ➔
                    </Button>
                  </Link>
                  <Link href="/dashboard/work">
                    <Button variant="outline" className="w-full border-slate-700 text-xs font-semibold flex items-center justify-center gap-2 hover:bg-slate-800">
                      <Zap className="h-3.5 w-3.5 text-primary" /> View Work Hub &amp; Timers ➔
                    </Button>
                  </Link>
                </div>
              ) : (
                <Button
                  onClick={handleSpawnLiveProject}
                  disabled={isSpawning}
                  className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold flex items-center justify-center gap-2 shadow-lg h-10 text-xs"
                >
                  {isSpawning ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
                  {isSpawning ? "Spawning Project & Tasks..." : "Spawn Live Project & Vault Archive"}
                </Button>
              )}

              <div className="pt-2 border-t border-border/30">
                <Button variant="ghost" size="sm" onClick={onBack} className="text-muted-foreground w-full">
                  <ArrowLeft className="h-3.5 w-3.5 mr-1.5" /> Back to SOW &amp; SOP
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
