"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  DEFAULT_DESIGN_TOKENS,
  serializeTokensToCss,
  serializeTokensToTailwind,
  serializeTokensToFigma,
} from "@/lib/vault_store"
import {
  Palette,
  Type,
  Maximize2,
  Copy,
  Check,
  Code,
  Download,
  Layers,
  Sparkles,
  ExternalLink,
  X,
} from "lucide-react"

export function DesignTokensHub() {
  const [tokens, setTokens] = useState(DEFAULT_DESIGN_TOKENS)
  const [copiedKey, setCopiedKey] = useState<string | null>(null)
  const [exportModalType, setExportModalType] = useState<"CSS" | "TAILWIND" | "FIGMA" | null>(null)
  const [copiedExport, setCopiedExport] = useState(false)

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text)
    setCopiedKey(key)
    setTimeout(() => setCopiedKey(null), 2000)
  }

  const getExportCode = () => {
    if (exportModalType === "CSS") return serializeTokensToCss(tokens)
    if (exportModalType === "TAILWIND") return serializeTokensToTailwind(tokens)
    if (exportModalType === "FIGMA") return serializeTokensToFigma(tokens)
    return ""
  }

  const handleCopyExport = () => {
    navigator.clipboard.writeText(getExportCode())
    setCopiedExport(true)
    setTimeout(() => setCopiedExport(false), 2000)
  }

  return (
    <div className="space-y-6">
      {/* Top Banner & Export Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-slate-900 border border-slate-700/80 shadow-md">
        <div>
          <h2 className="text-base font-bold text-foreground flex items-center gap-2">
            <Palette className="h-5 w-5 text-primary" /> Studio Design Tokens &amp; Specs Hub
          </h2>
          <p className="text-xs text-muted-foreground mt-1">
            Standardized color swatches, typography scales, border radii, and multi-format exporters.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setExportModalType("CSS")}
            className="h-8 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-foreground border-slate-700"
          >
            <Code className="h-3.5 w-3.5 mr-1 text-primary" /> Export CSS
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setExportModalType("TAILWIND")}
            className="h-8 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-foreground border-slate-700"
          >
            <Code className="h-3.5 w-3.5 mr-1 text-blue-400" /> Export Tailwind
          </Button>
          <Button
            size="sm"
            onClick={() => setExportModalType("FIGMA")}
            className="h-8 text-xs font-semibold bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm"
          >
            <Layers className="h-3.5 w-3.5 mr-1" /> Figma Tokens JSON
          </Button>
        </div>
      </div>

      {/* 1. COLOR PALETTES GRID */}
      <Card className="border-slate-800 bg-slate-900/60 shadow-lg">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
            <Palette className="h-4 w-4 text-primary" /> Studio Color Palette &amp; CSS Variables ({tokens.colors.length})
          </CardTitle>
          <CardDescription>WCAG AAA compliant dark and high-contrast surface tokens</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {tokens.colors.map(color => (
              <div
                key={color.key}
                className="p-3 rounded-xl bg-slate-950/80 border border-slate-800/80 hover:border-slate-700 transition-all flex flex-col justify-between"
              >
                <div>
                  <div
                    className="w-full h-12 rounded-lg mb-2.5 border border-slate-700/60 shadow-inner flex items-end justify-end p-1.5"
                    style={{ backgroundColor: color.hex }}
                  >
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/70 text-white backdrop-blur-sm">
                      {color.hex}
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-foreground">{color.name}</h4>
                  <p className="text-[11px] font-mono text-primary mt-0.5">{color.key}</p>
                  <p className="text-[10px] text-muted-foreground mt-1 line-clamp-2">{color.usage}</p>
                </div>

                <div className="pt-2 mt-2 border-t border-slate-800 flex items-center justify-between">
                  <span className="text-[10px] font-mono text-muted-foreground">{color.hsl}</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(color.hex, color.key)}
                    className="p-1 rounded hover:bg-slate-800 text-muted-foreground hover:text-foreground"
                    title="Copy Hex Code"
                  >
                    {copiedKey === color.key ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* 2. TYPOGRAPHY HIERARCHY */}
      <Card className="border-slate-800 bg-slate-900/60 shadow-lg">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
            <Type className="h-4 w-4 text-emerald-400" /> Typography Scale &amp; Font Pairings
          </CardTitle>
          <CardDescription>Headings set in Cabinet Grotesk; Body in Geist; Financials in JetBrains Mono</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {tokens.typography.map((type, idx) => (
            <div
              key={idx}
              className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-[10px] font-mono py-0 text-primary border-primary/40">
                    {type.fontSize} / {type.weight}
                  </Badge>
                  <span className="text-xs font-bold text-foreground">{type.name}</span>
                </div>
                <p className="text-[11px] text-muted-foreground">{type.usage}</p>
              </div>

              <div className="md:text-right">
                <p
                  className="text-foreground tracking-tight"
                  style={{
                    fontSize: type.fontSize === "36px" ? "22px" : type.fontSize,
                    fontWeight: type.weight,
                    fontFamily: type.fontFamily,
                  }}
                >
                  The quick brown fox jumps over the lazy dog.
                </p>
                <span className="text-[10px] font-mono text-muted-foreground">{type.fontFamily}</span>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* 3. RADII & SHADOW DEPTH */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="border-slate-800 bg-slate-900/60 shadow-lg">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-semibold flex items-center gap-2 text-foreground">
              <Maximize2 className="h-3.5 w-3.5 text-blue-400" /> Border Radius Tokens
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            {tokens.radii.map((r, i) => (
              <div key={i} className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between">
                <div>
                  <span className="font-semibold text-foreground">{r.name}</span>
                  <p className="text-[10px] text-muted-foreground">{r.usage}</p>
                </div>
                <span className="font-mono text-primary font-bold">{r.value}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="border-slate-800 bg-slate-900/60 shadow-lg">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-semibold flex items-center gap-2 text-foreground">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" /> Elevation &amp; Shadow Profiles
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            {tokens.shadows.map((s, i) => (
              <div key={i} className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between">
                <div>
                  <span className="font-semibold text-foreground">{s.name}</span>
                  <p className="text-[10px] text-muted-foreground">{s.usage}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(s.value, `sh-${i}`)}
                  className="p-1 rounded hover:bg-slate-800 text-muted-foreground hover:text-foreground"
                >
                  {copiedKey === `sh-${i}` ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                </button>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* ── EXPORT MODAL ── */}
      {exportModalType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="bg-slate-900 border border-slate-700/90 shadow-2xl rounded-2xl w-full max-w-xl overflow-hidden animate-scale-in">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <Code className="h-4 w-4 text-primary" /> Export Design Tokens ({exportModalType})
              </h3>
              <button
                type="button"
                onClick={() => setExportModalType(null)}
                className="p-1 rounded-lg hover:bg-slate-800 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-4">
              <textarea
                readOnly
                rows={12}
                value={getExportCode()}
                className="w-full text-xs rounded-xl border border-slate-800 bg-slate-950/90 p-3 font-mono leading-relaxed outline-none resize-none text-slate-200"
              />
            </div>
            <div className="p-3 bg-slate-950/60 border-t border-slate-800 flex items-center justify-end gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setExportModalType(null)}
                className="text-xs text-muted-foreground"
              >
                Close
              </Button>
              <Button
                size="sm"
                onClick={handleCopyExport}
                className="bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold flex items-center gap-1.5 shadow-sm"
              >
                {copiedExport ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedExport ? "Copied to Clipboard!" : "Copy Code"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
