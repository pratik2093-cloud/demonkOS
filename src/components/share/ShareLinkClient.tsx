"use client"

import { useState } from "react"
import { Copy, RefreshCw, ExternalLink, Share2, Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

interface ShareLinkClientProps {
  projectId: string
  quotedPrice: number
}

export function ShareLinkClient({ projectId, quotedPrice: _quotedPrice }: ShareLinkClientProps) {
  const [loading, setLoading]               = useState(false)
  const [showFinancials, setShowFinancials] = useState(false)
  const [shareUrl, setShareUrl]             = useState<string | null>(null)
  const [copied, setCopied]                 = useState(false)

  const generateLink = async (regenerate = false) => {
    try {
      setLoading(true)
      const res = await fetch("/api/share", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId, showFinancials, regenerate }),
      })
      const data = await res.json()
      if (data.url) {
        setShareUrl(window.location.origin + data.url)
      } else {
        console.error(data.error)
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const copyToClipboard = async () => {
    if (!shareUrl) return
    await navigator.clipboard.writeText(shareUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <Card className="border-border/40 bg-card shadow-sm mt-8">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Share2 className="w-5 h-5 text-blue-500" />
          Share with Client
        </CardTitle>
        <CardDescription>
          Generate a read-only link to share project progress with your client. No login required.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Toggle: show financials */}
        <label htmlFor="show-financials" className="flex items-center justify-between cursor-pointer select-none">
          <div className="space-y-0.5">
            <Label htmlFor="show-financials">Include Invoice Amounts</Label>
            <p className="text-sm text-muted-foreground">Show payment milestones and amounts to client</p>
          </div>
          {/* Native checkbox styled as toggle */}
          <div className="relative">
            <input
              id="show-financials"
              type="checkbox"
              checked={showFinancials}
              onChange={e => setShowFinancials(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-10 h-5 rounded-full bg-border peer-checked:bg-primary transition-colors" />
            <div className="absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
          </div>
        </label>

        {!shareUrl ? (
          <Button onClick={() => generateLink()} disabled={loading} className="w-full sm:w-auto">
            {loading
              ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
              : <Share2 className="w-4 h-4 mr-2" />}
            Generate Link
          </Button>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-2 p-3 bg-muted rounded-md border border-border overflow-hidden">
              <span className="text-sm text-muted-foreground truncate flex-1 select-all">{shareUrl}</span>
              <Button size="icon" variant="ghost" onClick={copyToClipboard} title="Copy to clipboard">
                {copied
                  ? <Check className="w-4 h-4 text-emerald-500" />
                  : <Copy className="w-4 h-4" />}
              </Button>
              <a href={shareUrl} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center justify-center h-9 w-9 rounded-md text-muted-foreground hover:text-foreground hover:bg-accent transition-colors">
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => generateLink(true)} disabled={loading}>
                <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                Regenerate Link
              </Button>
              <Button variant="default" size="sm" onClick={() => generateLink(false)} disabled={loading}>
                Update Settings
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
