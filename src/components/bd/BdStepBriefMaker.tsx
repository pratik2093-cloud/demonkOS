"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Sparkles, Loader2, Wand2, FileText, ArrowRight, ArrowLeft, CheckCircle2, Download } from "lucide-react"
import { DealRecord } from "@/lib/deals_store"
import { AiBriefSynthesizerModal } from "@/components/ai/AiBriefSynthesizerModal"

interface Props {
  deal: DealRecord
  onUpdate: (updated: Partial<DealRecord>) => void
  onNext: () => void
  onBack: () => void
}

export function BdStepBriefMaker({ deal, onUpdate, onNext, onBack }: Props) {
  const [isAiOpen, setIsAiOpen] = useState(false)
  const [problemStatement, setProblemStatement] = useState(
    deal.brief_data?.problemStatement ||
      "Client needs an overhaul of their visual positioning and digital experience to attract premium enterprise customers."
  )
  const [objectives, setObjectives] = useState<string>(
    deal.brief_data?.objectives?.join("\n") ||
      "- Launch unified brand design system\n- Increase discovery-to-close conversion by 35%\n- Deliver high-fidelity Figma components ready for development"
  )
  const [deliverables, setDeliverables] = useState<string>(
    deal.brief_data?.deliverables?.join("\n") ||
      "- Visual Identity & Logo System\n- Responsive Web App UI Screens (15+)\n- Production Design Tokens & Handoff Guide\n- Brand Collaterals & Deck Template"
  )
  const [constraints, setConstraints] = useState(
    deal.brief_data?.constraints ||
      "WCAG AAA compliance required. Modern dark/light theme. Fixed 6-week delivery milestone."
  )
  const [timelineWeeks, setTimelineWeeks] = useState(deal.brief_data?.timelineWeeks || 6)

  const handleApplyAi = (data: any) => {
    if (data.problemStatement) setProblemStatement(data.problemStatement)
    if (data.objectives?.length) setObjectives(data.objectives.join("\n"))
    if (data.deliverables?.length) setDeliverables(data.deliverables.join("\n"))
    if (data.constraints) setConstraints(data.constraints)
    if (data.timelineWeeks) setTimelineWeeks(data.timelineWeeks)
  }

  const handleSaveAndContinue = () => {
    const briefPayload = {
      problemStatement,
      objectives: objectives.split("\n").filter(Boolean),
      deliverables: deliverables.split("\n").filter(Boolean),
      constraints,
      timelineWeeks: Number(timelineWeeks),
    }

    onUpdate({
      brief_data: briefPayload,
      deal_stage: "SCOPING",
    })
    onNext()
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-slate-900 border border-slate-700/80 shadow-md">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-6 w-6 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-xs">2</span>
            <h2 className="text-lg font-bold text-foreground">Discovery Brief Synthesis</h2>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Extract scope, core problem statement, deliverables, and technical constraints.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            onClick={() => setIsAiOpen(true)}
            className="bg-primary/20 hover:bg-primary/30 text-primary border border-primary/40 font-semibold flex items-center gap-1.5"
          >
            <Sparkles className="h-4 w-4" /> AI Brief Synthesizer
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left 2 Cols: Form Sections */}
        <div className="md:col-span-2 space-y-4">
          <Card className="border-slate-800 bg-slate-900/60 shadow-lg">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                <FileText className="h-4 w-4 text-primary" /> Core Problem &amp; Opportunity
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="problemStatement" className="text-xs">Problem Statement &amp; Target Demographic</Label>
                <textarea
                  id="problemStatement"
                  rows={3}
                  value={problemStatement}
                  onChange={e => setProblemStatement(e.target.value)}
                  className="w-full text-xs rounded-lg border border-input bg-background/90 p-3 leading-relaxed focus:ring-1 focus:ring-primary resize-none"
                  placeholder="What is the core friction the client is solving?"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="objectives" className="text-xs">Strategic Objectives &amp; Success Criteria (One per line)</Label>
                <textarea
                  id="objectives"
                  rows={3}
                  value={objectives}
                  onChange={e => setObjectives(e.target.value)}
                  className="w-full text-xs rounded-lg border border-input bg-background/90 p-3 leading-relaxed focus:ring-1 focus:ring-primary font-mono resize-none"
                  placeholder="- Launch new brand identity\n- Redesign conversion funnel"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="deliverables" className="text-xs">Deliverables Inventory (One per line)</Label>
                <textarea
                  id="deliverables"
                  rows={3}
                  value={deliverables}
                  onChange={e => setDeliverables(e.target.value)}
                  className="w-full text-xs rounded-lg border border-input bg-background/90 p-3 leading-relaxed focus:ring-1 focus:ring-primary font-mono resize-none"
                  placeholder="- Master Design Tokens\n- 15 High-Fidelity UI Screens"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="constraints" className="text-xs">Technical / Platform Constraints</Label>
                  <Input
                    id="constraints"
                    value={constraints}
                    onChange={e => setConstraints(e.target.value)}
                    className="h-9 text-xs"
                    placeholder="e.g. Next.js 15, SolidWorks STEP"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="timelineWeeks" className="text-xs">Estimated Timeline (Weeks)</Label>
                  <Input
                    id="timelineWeeks"
                    type="number"
                    value={timelineWeeks}
                    onChange={e => setTimelineWeeks(Number(e.target.value))}
                    className="h-9 text-xs font-mono font-bold text-primary"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Col: Handoff Preview & Navigation */}
        <div className="space-y-4">
          <Card className="border-slate-800 bg-slate-900/80 shadow-lg">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" /> Brief Handoff State
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <div className="p-3 bg-slate-800/80 rounded-xl border border-slate-700/80 space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Client:</span>
                  <span className="font-semibold text-foreground">{deal.client_name || "Prospect"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Discipline:</span>
                  <span className="font-mono text-primary">{deal.service_type}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Timeline:</span>
                  <span className="font-mono">{timelineWeeks} Weeks</span>
                </div>
              </div>

              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Saving this brief will auto-populate the master scoping template and pricing waterfall in Step 3.
              </p>

              <div className="flex flex-col gap-2 pt-2 border-t border-border/30">
                <Button
                  onClick={handleSaveAndContinue}
                  className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold flex items-center justify-center gap-2 shadow-md"
                >
                  Save &amp; Proceed to Scoping <ArrowRight className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="sm" onClick={onBack} className="text-muted-foreground">
                  <ArrowLeft className="h-3.5 w-3.5 mr-1.5" /> Back to Client Intake
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* AI Synthesizer Modal */}
      <AiBriefSynthesizerModal
        isOpen={isAiOpen}
        onClose={() => setIsAiOpen(false)}
        onApply={handleApplyAi}
      />
    </div>
  )
}
