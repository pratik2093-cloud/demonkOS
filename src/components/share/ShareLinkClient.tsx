"use client"

import { useState, useEffect } from "react"
import {
  Copy,
  RefreshCw,
  ExternalLink,
  Share2,
  Check,
  Lock,
  Key,
  ShieldCheck,
  UserCheck,
  Send,
  Eye,
  Sparkles,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

interface ShareLinkClientProps {
  projectId: string
  quotedPrice?: number
  clientId?: string | null
  clientName?: string | null
  projectName?: string | null
}

export function ShareLinkClient({
  projectId,
  quotedPrice: _quotedPrice,
  clientId: _clientId,
  clientName,
  projectName = "Studio Project",
}: ShareLinkClientProps) {
  const [loading, setLoading] = useState(false)
  const [showFinancials, setShowFinancials] = useState(false)
  const [shareUrl, setShareUrl] = useState<string | null>(null)
  const [shareToken, setShareToken] = useState<string | null>(null)
  const [credentials, setCredentials] = useState<{ clientId: string; accessCode: string } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [copiedLink, setCopiedLink] = useState(false)
  const [copiedFullInvite, setCopiedFullInvite] = useState(false)

  const generateLink = async (regenerate = false) => {
    try {
      setLoading(true)
      setError(null)
      const res = await fetch("/api/share", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId, showFinancials, regenerate }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok && data.url) {
        setShareUrl(window.location.origin + data.url)
        setShareToken(data.token)
        if (data.credentials) setCredentials(data.credentials)
      } else {
        setError(data.error || "Unable to load client portal link")
      }
    } catch {
      setError("Network error while loading client portal link")
    } finally {
      setLoading(false)
    }
  }

  // Auto load active token on mount
  useEffect(() => {
    const timer = setTimeout(() => { void generateLink(false) }, 0)
    return () => clearTimeout(timer)
  }, [projectId])

  const copyLinkOnly = async () => {
    if (!shareUrl) return
    await navigator.clipboard.writeText(shareUrl)
    setCopiedLink(true)
    setTimeout(() => setCopiedLink(false), 2000)
  }

  const copyFullInviteMessage = async () => {
    if (!shareUrl || !credentials) return
    const inviteMessage = `🚀 deMONK Studio — Secure Client Project Portal
Project: ${projectName}
Client: ${clientName || "Client Partner"}

🔗 Portal Link:
${shareUrl}

🔐 Client Access Credentials:
Client Access ID: ${credentials.clientId}
Access Password: ${credentials.accessCode}

You can track milestone progress, inspect live task updates, access project deliverables & Figma files, and record milestone approvals.`

    await navigator.clipboard.writeText(inviteMessage)
    setCopiedFullInvite(true)
    setTimeout(() => setCopiedFullInvite(false), 2500)
  }

  return (
    <Card className="border-slate-800 bg-slate-900/80 shadow-xl overflow-hidden">
      <CardHeader className="pb-3 border-b border-slate-800/80">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
              <ShieldCheck className="w-4 h-4 text-primary" /> Secure Client Portal Credentials
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground mt-0.5">
              Password-protected portal for milestone sign-offs, task updates &amp; deliverables
            </CardDescription>
          </div>
          <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 text-[10px] font-mono">
            🔒 Gate Active
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="p-5 space-y-4">
        {error && (
          <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
            {error}
          </div>
        )}

        {/* Credentials Display Box */}
        <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-mono text-muted-foreground block flex items-center gap-1">
                <UserCheck className="w-3 h-3 text-primary" /> Client Access ID
              </span>
              <div className="h-8 px-3 rounded-md bg-slate-900 border border-slate-800 flex items-center justify-between text-xs font-mono font-bold text-foreground select-all">
                <span>{credentials?.clientId || "Loading..."}</span>
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-[10px] uppercase font-mono text-muted-foreground block flex items-center gap-1">
                <Key className="w-3 h-3 text-emerald-400" /> Access Password / Passcode
              </span>
              <div className="h-8 px-3 rounded-md bg-slate-900 border border-slate-800 flex items-center justify-between text-xs font-mono font-bold text-emerald-400 select-all">
                <span>{credentials?.accessCode || "Loading..."}</span>
              </div>
            </div>
          </div>

          {/* Shareable Link Input */}
          <div className="space-y-1 pt-1">
            <span className="text-[10px] uppercase font-mono text-muted-foreground block">
              Direct Client Portal Link
            </span>
            <div className="flex items-center gap-2">
              <div className="h-8 px-3 rounded-md bg-slate-900 border border-slate-800 flex-1 flex items-center text-xs text-muted-foreground font-mono truncate select-all">
                {shareUrl || "Generating secure client URL..."}
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={copyLinkOnly}
                disabled={!shareUrl}
                className="h-8 text-xs px-2.5 shrink-0"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </Button>
              {shareUrl && (
                <a
                  href={shareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center h-8 px-2.5 rounded-md bg-slate-800 hover:bg-slate-700 text-foreground text-xs font-semibold shrink-0"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center gap-2 pt-1">
          <Button
            onClick={copyFullInviteMessage}
            disabled={!shareUrl || !credentials}
            className="w-full sm:flex-1 h-9 text-xs font-semibold bg-primary hover:bg-primary/90 text-primary-foreground shadow flex items-center justify-center gap-1.5"
          >
            {copiedFullInvite ? (
              <>
                <Check className="w-3.5 h-3.5" /> Invite &amp; Credentials Copied!
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" /> Copy Client Invite &amp; Credentials
              </>
            )}
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => generateLink(true)}
            disabled={loading}
            className="w-full sm:w-auto h-9 text-xs border-slate-800 hover:bg-slate-800 text-muted-foreground hover:text-foreground flex items-center gap-1"
          >
            <RefreshCw className={cn("w-3.5 h-3.5", loading && "animate-spin")} />
            Regenerate Token
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
