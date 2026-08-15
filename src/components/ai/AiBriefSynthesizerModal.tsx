"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Sparkles, Loader2, Wand2, Check } from "lucide-react"

interface AiBriefSynthesizerModalProps {
  isOpen: boolean
  onClose: () => void
  onApply: (data: any) => void
}

export function AiBriefSynthesizerModal({
  isOpen,
  onClose,
  onApply,
}: AiBriefSynthesizerModalProps) {
  const [rawText, setRawText] = useState("")
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<any | null>(null)

  const handleSample = (type: string) => {
    if (type === "HARDWARE") {
      setRawText(`Client: Vayu Robotics
Meeting Notes with Founder:
We need a full industrial design enclosure for our new IoT air quality monitor. Looking for a minimalist Scandinavian aesthetic (RAL 9003 matte white with sandblasted anodized aluminum grille). Need 3D CAD modeling in SolidWorks, rapid SLA prototyping (3 sample units), and packaging dieline for retail. Target timeline is 8 weeks. Budget around ₹4.5 Lakhs.`)
    } else if (type === "BRAND") {
      setRawText(`Client: Moksha Organics
Discovery Transcript:
Looking to launch a premium ayurvedic skincare line for Gen-Z. Need complete brand identity, logo, typography system, custom illustrations, packaging jars/boxes for 6 SKUs, and brand guidelines deck. Need it done within 4 weeks.`)
    } else {
      setRawText(`Client: PayStream Finance
Brief:
We are building a B2B treasury management platform for startups in India. Need complete Figma design system with light/dark theme, responsive web app (15 screens), mobile responsive views, and interactive micro-animations. Timeline 6 weeks.`)
    }
  }

  const handleSynthesize = async () => {
    if (!rawText.trim()) return
    setLoading(true)
    try {
      const res = await fetch("/api/ai/brief-synthesizer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawText }),
      })
      if (res.ok) {
        const data = await res.json()
        setResult(data)
      }
    } catch (err) {
      console.error("Failed to synthesize brief", err)
    } finally {
      setLoading(false)
    }
  }

  const handleApplyResult = () => {
    if (result) {
      onApply(result)
      onClose()
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={open => { if (!open) onClose() }}>
      <DialogContent className="max-w-xl bg-card/95 backdrop-blur-md border-primary/40 shadow-2xl">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary animate-pulse" />
            AI Studio Brief Synthesizer
          </DialogTitle>
          <DialogDescription>
            Paste unstructured client meeting transcripts or WhatsApp notes. AI will extract structured scope, deliverables, and service classification.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          {/* Quick presets */}
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span>Try sample:</span>
            <button
              type="button"
              onClick={() => handleSample("HARDWARE")}
              className="px-2 py-0.5 rounded bg-muted/60 hover:bg-muted text-foreground text-[11px]"
            >
              IoT Hardware & CMF
            </button>
            <button
              type="button"
              onClick={() => handleSample("BRAND")}
              className="px-2 py-0.5 rounded bg-muted/60 hover:bg-muted text-foreground text-[11px]"
            >
              Brand & Packaging
            </button>
            <button
              type="button"
              onClick={() => handleSample("UIUX")}
              className="px-2 py-0.5 rounded bg-muted/60 hover:bg-muted text-foreground text-[11px]"
            >
              SaaS UI/UX
            </button>
          </div>

          <textarea
            rows={5}
            placeholder="Paste raw transcript, client email, or meeting notes here..."
            value={rawText}
            onChange={e => setRawText(e.target.value)}
            className="w-full rounded-md border border-input bg-background p-3 text-xs shadow-sm focus:outline-none focus:ring-1 focus:ring-ring resize-none font-mono"
          />

          {result && (
            <div className="p-3 bg-muted/40 rounded-lg border border-border/50 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-primary">Extracted Brief Overview:</span>
                <span className="px-2 py-0.5 rounded bg-primary/10 text-primary text-[10px] font-bold">
                  {result.serviceType}
                </span>
              </div>
              <p><strong>Client:</strong> {result.clientName} ({result.industry})</p>
              <p><strong>Target Timeline:</strong> {result.timelineWeeks} Weeks</p>
              <div>
                <strong>Key Deliverables:</strong>
                <ul className="list-disc list-inside mt-0.5 text-muted-foreground">
                  {result.deliverables?.map((d: string, i: number) => (
                    <li key={i}>{d}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-border/50">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            {!result ? (
              <Button
                type="button"
                onClick={handleSynthesize}
                disabled={loading || !rawText.trim()}
                className="flex items-center gap-1.5"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
                {loading ? "Synthesizing..." : "Synthesize Brief"}
              </Button>
            ) : (
              <Button
                type="button"
                onClick={handleApplyResult}
                className="bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5"
              >
                <Check className="h-4 w-4" />
                Apply to Brief Form
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
