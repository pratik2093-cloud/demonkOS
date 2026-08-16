"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Calendar,
  Layers,
  DollarSign,
  Save,
  MessageSquare,
  FileCheck,
} from "lucide-react"
import { formatINR } from "@/lib/pricing"
import { ProjectRetrospective } from "@/lib/operations_store"

interface Props {
  projectId: string
  projectName: string
  quotedPrice: number
  totalEstimatedHours: number
  totalActualHours: number
  totalStagesCount: number
  retrospective: ProjectRetrospective | null
  onSave: (data: any) => void
}

export function ProjectRetrospectiveView({
  projectId,
  projectName,
  quotedPrice,
  totalEstimatedHours,
  totalActualHours,
  totalStagesCount,
  retrospective,
  onSave,
}: Props) {
  const [whatWentWell, setWhatWentWell] = useState(
    retrospective?.what_went_well ||
      "Delivered high-tolerance industrial enclosure CAD within target weight budget. Rapid 3D printing validation saved 2 weeks of tooling rework."
  )
  const [whatWentWrong, setWhatWentWrong] = useState(
    retrospective?.what_went_wrong ||
      "Client added ultrasonic welding ribs late in Phase 3 without initial DFM signoff, requiring 1 extra design revision cycle."
  )
  const [changesNeeded, setChangesNeeded] = useState(
    retrospective?.changes_needed ||
      "Enforce mandatory technical sign-off on tool slide mechanisms before advancing from Phase 2 (Concept) to Phase 3 (CAD Detail)."
  )
  const [keyLessons, setKeyLessons] = useState(
    retrospective?.key_lessons ||
      "Proactive Change Request tagging for mechanical tolerance revisions protected studio margins and set clear commercial boundaries with client."
  )
  const [isSaving, setIsSaving] = useState(false)
  const [saveSuccess, setSaveSuccess] = useState(false)

  const plannedHours = retrospective?.planned_hours || totalEstimatedHours || 160
  const actualHours = retrospective?.actual_hours || totalActualHours || 178
  const hoursVariancePct = plannedHours > 0 ? Math.round(((actualHours - plannedHours) / plannedHours) * 100) : 0

  const plannedWeeks = retrospective?.planned_weeks || 7
  const actualWeeks = retrospective?.actual_weeks || 8
  const timelineVarianceWeeks = actualWeeks - plannedWeeks

  const plannedDeliverables = retrospective?.planned_deliverables || totalStagesCount || 8
  const actualDeliverables = retrospective?.actual_deliverables || totalStagesCount + 1
  const deliverablesVariance = actualDeliverables - plannedDeliverables

  const includedRevisions = retrospective?.included_revisions || 3
  const usedRevisions = retrospective?.used_revisions || 4

  const expectedMarginPct = retrospective?.expected_margin_pct || 42
  const actualMarginPct = retrospective?.actual_margin_pct || 36
  const marginVariancePct = actualMarginPct - expectedMarginPct

  const handleSave = async () => {
    setIsSaving(true)
    setSaveSuccess(false)

    const payload = {
      project_id: projectId,
      planned_hours: plannedHours,
      actual_hours: actualHours,
      planned_weeks: plannedWeeks,
      actual_weeks: actualWeeks,
      planned_deliverables: plannedDeliverables,
      actual_deliverables: actualDeliverables,
      included_revisions: includedRevisions,
      used_revisions: usedRevisions,
      expected_margin_pct: expectedMarginPct,
      actual_margin_pct: actualMarginPct,
      what_went_well: whatWentWell,
      what_went_wrong: whatWentWrong,
      changes_needed: changesNeeded,
      key_lessons: keyLessons,
      submitted_by: "Pratik Jagtap (Director)",
    }

    try {
      const res = await fetch(`/api/operations/retrospective/${projectId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      if (res.ok) {
        onSave(payload)
        setSaveSuccess(true)
        setTimeout(() => setSaveSuccess(false), 2500)
      }
    } catch (_) {}

    setIsSaving(false)
  }

  return (
    <div className="space-y-6">
      {/* ── PLANNED VS ACTUAL METRIC WATERFALL ── */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-1">
          <span className="text-[10px] font-mono uppercase text-muted-foreground font-bold">Hours Variance</span>
          <p className="text-lg font-mono font-black text-foreground">{actualHours}h <span className="text-xs text-muted-foreground">/ {plannedHours}h</span></p>
          <Badge variant={hoursVariancePct > 10 ? "destructive" : "success"} className="text-[9px] px-1.5 py-0">
            {hoursVariancePct > 0 ? `+${hoursVariancePct}%` : `${hoursVariancePct}%`}
          </Badge>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-1">
          <span className="text-[10px] font-mono uppercase text-muted-foreground font-bold">Timeline Variance</span>
          <p className="text-lg font-mono font-black text-foreground">{actualWeeks}w <span className="text-xs text-muted-foreground">/ {plannedWeeks}w</span></p>
          <Badge variant={timelineVarianceWeeks > 0 ? "warning" : "success"} className="text-[9px] px-1.5 py-0">
            {timelineVarianceWeeks > 0 ? `+${timelineVarianceWeeks} week(s)` : "On Time"}
          </Badge>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-1">
          <span className="text-[10px] font-mono uppercase text-muted-foreground font-bold">Deliverables</span>
          <p className="text-lg font-mono font-black text-foreground">{actualDeliverables} <span className="text-xs text-muted-foreground">/ {plannedDeliverables}</span></p>
          <Badge variant="outline" className="text-[9px] px-1.5 py-0 border-slate-700">
            {deliverablesVariance > 0 ? `+${deliverablesVariance} scope items` : "Exact"}
          </Badge>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-1">
          <span className="text-[10px] font-mono uppercase text-muted-foreground font-bold">Revisions</span>
          <p className="text-lg font-mono font-black text-foreground">{usedRevisions} <span className="text-xs text-muted-foreground">/ {includedRevisions}</span></p>
          <Badge variant={usedRevisions > includedRevisions ? "warning" : "success"} className="text-[9px] px-1.5 py-0">
            {usedRevisions > includedRevisions ? `+${usedRevisions - includedRevisions} excess` : "Within Scope"}
          </Badge>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-1">
          <span className="text-[10px] font-mono uppercase text-muted-foreground font-bold">Net Margin</span>
          <p className="text-lg font-mono font-black text-emerald-400">{actualMarginPct}% <span className="text-xs text-muted-foreground">/ {expectedMarginPct}%</span></p>
          <Badge variant={marginVariancePct < -5 ? "destructive" : "success"} className="text-[9px] px-1.5 py-0">
            {marginVariancePct > 0 ? `+${marginVariancePct}%` : `${marginVariancePct}%`}
          </Badge>
        </div>
      </div>

      {/* ── QUALITATIVE LESSONS & INTERNAL AUDIT ── */}
      <Card className="border-slate-800 bg-slate-900/80 shadow-md">
        <CardHeader className="py-3.5 px-4 border-b border-slate-800 bg-slate-950/60 flex flex-row items-center justify-between space-y-0 rounded-t-xl">
          <div>
            <CardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-400" /> Studio Project Retrospective &amp; Institutional Memory
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground">
              Deterministic operational audit for completed delivery reference
            </CardDescription>
          </div>
          {saveSuccess && (
            <Badge variant="success" className="text-xs px-2 py-0.5 animate-fade-in">
              ✅ Retrospective Saved!
            </Badge>
          )}
        </CardHeader>
        <CardContent className="p-4 space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="font-bold text-foreground flex items-center gap-1.5 text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" /> What Went Exceptionally Well?
              </Label>
              <textarea
                rows={3}
                value={whatWentWell}
                onChange={(e) => setWhatWentWell(e.target.value)}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="font-bold text-foreground flex items-center gap-1.5 text-amber-400">
                <AlertTriangle className="h-3.5 w-3.5" /> Where Did Friction or Scope Creep Occur?
              </Label>
              <textarea
                rows={3}
                value={whatWentWrong}
                onChange={(e) => setWhatWentWrong(e.target.value)}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="font-bold text-foreground flex items-center gap-1.5 text-primary">
                <Layers className="h-3.5 w-3.5" /> What Process Rules Should We Change for Next Time?
              </Label>
              <textarea
                rows={3}
                value={changesNeeded}
                onChange={(e) => setChangesNeeded(e.target.value)}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="font-bold text-foreground flex items-center gap-1.5 text-blue-400">
                <FileCheck className="h-3.5 w-3.5" /> Key Architectural &amp; Governance Lessons
              </Label>
              <textarea
                rows={3}
                value={keyLessons}
                onChange={(e) => setKeyLessons(e.target.value)}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2 border-t border-slate-800">
            <Button
              size="sm"
              onClick={handleSave}
              disabled={isSaving}
              className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs flex items-center gap-1.5"
            >
              <Save className="h-3.5 w-3.5" />
              {isSaving ? "Saving Retrospective..." : "Save Retrospective Insights"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
