"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  DEFAULT_BRAND_ASSETS,
  BrandAsset,
} from "@/lib/vault_store"
import {
  Sparkles,
  Download,
  Copy,
  Check,
  ExternalLink,
  Layers,
  FileCode,
  Image as ImageIcon,
} from "lucide-react"

export function BrandKitView() {
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const handleCopySvg = (id: string, svgContent: string) => {
    navigator.clipboard.writeText(svgContent)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const deMonkLogoSvg = `<svg width="220" height="48" viewBox="0 0 220 48" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect width="48" height="48" rx="12" fill="#F59E0B"/>
  <path d="M14 34V14L24 26L34 14V34" stroke="#020617" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
  <text x="60" y="32" font-family="'Cabinet Grotesk', sans-serif" font-size="22" font-weight="800" fill="#F8FAFC" letter-spacing="-0.5">deMONK</text>
  <text x="160" y="32" font-family="'Cabinet Grotesk', sans-serif" font-size="14" font-weight="600" fill="#F59E0B" letter-spacing="1.5">OS</text>
</svg>`

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-700/80 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-foreground flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-amber-400" /> deMONK Official Studio Brand Kit
          </h2>
          <p className="text-xs text-muted-foreground mt-1">
            Master vector logos, typography specifications, color codes, and presentation slide templates.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30 text-xs px-3 py-1 font-mono">
            BRAND v2.4 MASTER
          </Badge>
        </div>
      </div>

      {/* 1. MASTER LOGOS & MARKS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Dark Background Logo */}
        <Card className="border-slate-800 bg-slate-900/70 shadow-lg">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <Badge variant="outline" className="text-[10px] text-amber-400 border-amber-500/30">Primary Logo (Dark Surface)</Badge>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleCopySvg("logo-dark", deMonkLogoSvg)}
                className="h-7 text-[10px] font-semibold bg-slate-800 hover:bg-slate-700"
              >
                {copiedId === "logo-dark" ? <Check className="h-3 w-3 text-emerald-400 mr-1" /> : <Copy className="h-3 w-3 mr-1" />}
                {copiedId === "logo-dark" ? "SVG Copied!" : "Copy SVG"}
              </Button>
            </div>
            <CardTitle className="text-xs font-bold text-foreground mt-2">Master Horizontal Lockup</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="p-8 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-amber-500 flex items-center justify-center font-bold text-slate-950 shadow-md">
                  <span className="text-2xl font-black">M</span>
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-black tracking-tight text-white font-heading">deMONK</span>
                  <span className="text-sm font-bold tracking-widest text-amber-400 font-mono">OS</span>
                </div>
              </div>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Primary brand lockup for pitch decks, client proposals, and public portals. Minimum width: 140px.
            </p>
          </CardContent>
        </Card>

        {/* Monogram Icon */}
        <Card className="border-slate-800 bg-slate-900/70 shadow-lg">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <Badge variant="outline" className="text-[10px] text-primary border-primary/30">App Monogram (192 &amp; 512px)</Badge>
              <a
                href="/icons/icon-512.svg"
                download="demonk-icon-512.svg"
                className="inline-flex items-center gap-1 text-[10px] font-semibold text-primary hover:underline"
              >
                <Download className="h-3 w-3" /> Download 512px SVG
              </a>
            </div>
            <CardTitle className="text-xs font-bold text-foreground mt-2">Radiant Amber Monogram</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="p-8 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center font-black text-slate-950 shadow-xl border border-amber-300/40">
                <span className="text-3xl">M</span>
              </div>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Used for mobile home screens, PWA favicons, social avatars, and app headers.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* 2. PRESENTATION & DECK TEMPLATES */}
      <Card className="border-slate-800 bg-slate-900/70 shadow-lg">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
            <Layers className="h-4 w-4 text-blue-400" /> Standard Pitch Deck &amp; Proposal Templates
          </CardTitle>
          <CardDescription>Ready-to-use Figma components and Keynote slide decks</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {DEFAULT_BRAND_ASSETS.map(asset => (
              <div
                key={asset.id}
                className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 flex items-start justify-between gap-3 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="text-[9px]">{asset.fileType}</Badge>
                    {asset.dimensions && <span className="text-[10px] font-mono text-muted-foreground">{asset.dimensions}</span>}
                  </div>
                  <h4 className="font-bold text-foreground">{asset.title}</h4>
                  <p className="text-[11px] text-muted-foreground">{asset.description}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
