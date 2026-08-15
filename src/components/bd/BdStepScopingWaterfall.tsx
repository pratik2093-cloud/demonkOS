"use client"

import { useState, useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { MASTER_TEMPLATES, TemplateStage } from "@/lib/templates"
import { calculateStage, calculateWaterfall, formatINR } from "@/lib/pricing"
import {
  Layers,
  Plus,
  Trash2,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  DollarSign,
  ShieldCheck,
  AlertCircle,
  Clock,
} from "lucide-react"
import { DealRecord } from "@/lib/deals_store"

interface Props {
  deal: DealRecord
  onUpdate: (updated: Partial<DealRecord>) => void
  onNext: () => void
  onBack: () => void
}

export function BdStepScopingWaterfall({ deal, onUpdate, onNext, onBack }: Props) {
  const initialTpl =
    MASTER_TEMPLATES.find(t => t.id === deal.template_id) ||
    MASTER_TEMPLATES.find(t => t.serviceType === deal.service_type) ||
    MASTER_TEMPLATES[0]

  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(initialTpl.id)
  const [stages, setStages] = useState<TemplateStage[]>(
    deal.scope_stages && deal.scope_stages.length > 0 ? deal.scope_stages : initialTpl.stages
  )
  const [marginPct, setMarginPct] = useState(initialTpl.defaultMarginPct || 25)
  const [commissionPct, setCommissionPct] = useState(initialTpl.defaultCommissionPct || 5)
  const [bufferPct, setBufferPct] = useState(initialTpl.defaultBufferPct || 10)

  const handleTemplateSwitch = (tplId: string) => {
    setSelectedTemplateId(tplId)
    const tpl = MASTER_TEMPLATES.find(t => t.id === tplId)
    if (tpl) {
      setStages(JSON.parse(JSON.stringify(tpl.stages)))
      setMarginPct(tpl.defaultMarginPct)
      setCommissionPct(tpl.defaultCommissionPct)
      setBufferPct(tpl.defaultBufferPct)
    }
  }

  // Calculate live waterfall
  const waterfall = useMemo(() => {
    const calculatedStages = stages.map((s, i) =>
      calculateStage({
        id: `s-${i}`,
        stageName: s.stageName,
        roleName: s.roleName,
        hrsPerPerson: s.hrsPerPerson,
        numPeople: s.numPeople,
        hourlyRate: s.hourlyRate,
        sortOrder: i,
      })
    )
    return calculateWaterfall(calculatedStages, marginPct, commissionPct, bufferPct)
  }, [stages, marginPct, commissionPct, bufferPct])

  const totalLaborHours = useMemo(() => {
    return stages.reduce((sum, s) => sum + (s.hrsPerPerson || 0) * (s.numPeople || 1), 0)
  }, [stages])

  const handleSaveAndContinue = () => {
    onUpdate({
      template_id: selectedTemplateId,
      scope_stages: stages,
      target_value: waterfall.quotedPrice,
      deal_stage: "AGREEMENT_DRAFT",
    })
    onNext()
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-slate-900 border border-slate-700/80 shadow-md">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-6 w-6 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-xs">3</span>
            <h2 className="text-lg font-bold text-foreground">Master Discipline Scoping &amp; Pricing Waterfall</h2>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Configure delivery stages, allocate team roles, and calculate direct labor &amp; studio profit margins.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge className="bg-primary/20 text-primary border-primary/40 font-mono text-sm px-3 py-1 font-bold">
            QUOTED: {formatINR(waterfall.quotedPrice)}
          </Badge>
        </div>
      </div>

      {/* Template Selector Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 hide-scrollbar">
        {MASTER_TEMPLATES.map(tpl => (
          <button
            key={tpl.id}
            type="button"
            onClick={() => handleTemplateSwitch(tpl.id)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border ${
              selectedTemplateId === tpl.id
                ? "bg-primary text-primary-foreground border-primary shadow-md"
                : "bg-slate-900 text-muted-foreground border-slate-800 hover:bg-slate-800 hover:text-foreground"
            }`}
          >
            {tpl.name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Stages Table */}
        <div className="lg:col-span-2 space-y-4">
          <Card className="border-slate-800 bg-slate-900/60 shadow-lg">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                  <Layers className="h-4 w-4 text-primary" /> Delivery Stages &amp; Role Allocations ({stages.length})
                </CardTitle>
                <CardDescription>Includes pre-project BD/PM tasks and core execution stages</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {stages.map((stage, idx) => (
                <div
                  key={idx}
                  className={`p-3.5 rounded-xl border transition-all ${
                    stage.isPreTask
                      ? "bg-amber-500/5 border-amber-500/30"
                      : "bg-slate-950/70 border-slate-800/80"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-muted-foreground">{idx + 1}.</span>
                      <span className="text-xs font-bold text-foreground">{stage.stageName}</span>
                      {stage.isPreTask && (
                        <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/40 text-[10px] py-0">
                          Pre-Project BD/PM
                        </Badge>
                      )}
                    </div>
                    <span className="text-xs font-mono font-bold text-primary">
                      {formatINR((stage.hrsPerPerson || 0) * (stage.numPeople || 1) * (stage.hourlyRate || 0))}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div className="space-y-1">
                      <Label className="text-[10px] text-muted-foreground">Assigned Role</Label>
                      <Input
                        value={stage.roleName}
                        onChange={e => {
                          const upd = [...stages]
                          upd[idx].roleName = e.target.value
                          setStages(upd)
                        }}
                        className="h-7 text-xs bg-slate-900"
                      />
                    </div>

                    <div className="space-y-1">
                      <Label className="text-[10px] text-muted-foreground">Hours / Person</Label>
                      <Input
                        type="number"
                        value={stage.hrsPerPerson}
                        onChange={e => {
                          const upd = [...stages]
                          upd[idx].hrsPerPerson = Number(e.target.value)
                          setStages(upd)
                        }}
                        className="h-7 text-xs bg-slate-900 font-mono text-blue-400"
                      />
                    </div>

                    <div className="space-y-1">
                      <Label className="text-[10px] text-muted-foreground">Hourly Rate (₹)</Label>
                      <Input
                        type="number"
                        value={stage.hourlyRate}
                        onChange={e => {
                          const upd = [...stages]
                          upd[idx].hourlyRate = Number(e.target.value)
                          setStages(upd)
                        }}
                        className="h-7 text-xs bg-slate-900 font-mono text-emerald-400"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Right Col: Mathematical Pricing Waterfall */}
        <div className="space-y-4">
          <Card className="border-slate-800 bg-slate-900/90 shadow-xl">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                <DollarSign className="h-4 w-4 text-emerald-400" /> KPI Pricing Waterfall
              </CardTitle>
              <CardDescription>Mathematical margin engine</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="space-y-2 p-3 bg-slate-950/80 rounded-xl border border-slate-800">
                <div className="flex justify-between py-1 border-b border-slate-800">
                  <span className="text-muted-foreground">Direct Labor Hours:</span>
                  <span className="font-mono font-bold text-foreground">{totalLaborHours} hrs</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-800">
                  <span className="text-muted-foreground">Direct Labor Cost:</span>
                  <span className="font-mono text-foreground">{formatINR(waterfall.directLabourCost)}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-800">
                  <span className="text-muted-foreground">Studio Margin ({marginPct}%):</span>
                  <span className="font-mono text-emerald-400">+{formatINR(waterfall.profitMarginAmount)}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-800">
                  <span className="text-muted-foreground font-semibold">Project Base Cost:</span>
                  <span className="font-mono font-bold text-foreground">{formatINR(waterfall.projectBaseCost)}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-800">
                  <span className="text-muted-foreground">Floor Price (0% Buffer):</span>
                  <span className="font-mono font-bold text-amber-400">{formatINR(waterfall.floorPrice)}</span>
                </div>
                <div className="flex justify-between py-1.5 font-bold text-sm bg-primary/10 px-2 rounded-lg text-primary">
                  <span>Quoted Price (+10% Buffer):</span>
                  <span className="font-mono">{formatINR(waterfall.quotedPrice)}</span>
                </div>
              </div>

              {/* Sliders */}
              <div className="space-y-3 pt-2">
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-muted-foreground">Target Margin %</span>
                    <span className="font-mono text-emerald-400 font-bold">{marginPct}%</span>
                  </div>
                  <input
                    type="range"
                    min="15"
                    max="50"
                    value={marginPct}
                    onChange={e => setMarginPct(Number(e.target.value))}
                    className="w-full accent-emerald-500 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-muted-foreground">Negotiation Buffer %</span>
                    <span className="font-mono text-primary font-bold">{bufferPct}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="20"
                    value={bufferPct}
                    onChange={e => setBufferPct(Number(e.target.value))}
                    className="w-full accent-primary h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2 pt-3 border-t border-border/30">
                <Button
                  onClick={handleSaveAndContinue}
                  className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold flex items-center justify-center gap-2 shadow-md"
                >
                  Save &amp; Generate SOW / SOP <ArrowRight className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="sm" onClick={onBack} className="text-muted-foreground">
                  <ArrowLeft className="h-3.5 w-3.5 mr-1.5" /> Back to Brief
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
