"use client"

import { useState, useCallback, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import {
  Plus, Trash2, GripVertical, Lock, Unlock, AlertTriangle,
  CheckCircle2, XCircle, RefreshCw, Save, ToggleLeft, ToggleRight,
  ChevronDown, Info,
} from "lucide-react"
import {
  DndContext, closestCenter, PointerSensor, useSensor, useSensors,
} from "@dnd-kit/core"
import {
  SortableContext, useSortable, verticalListSortingStrategy, arrayMove,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"

import {
  calculateFullProject, formatINR, formatIndianNumber,
  type StageInput, type PricingResult,
} from "@/lib/pricing"

// ── Types ──────────────────────────────────────────────────────────────────

export interface StageRow extends StageInput {
  id: string
  templateEligible: boolean
  hoursReductionPct: number
}

export interface ProjectEditorProps {
  projectId?: string          // undefined = new project
  initialData?: {
    name: string
    clientId: string
    serviceType: string
    profitMarginPct: number
    commissionPct: number
    negotiationBufferPct: number
    useCustomPricing: boolean
    pricingLocked: boolean
    stages: StageRow[]
  }
  globalRates: Array<{ role_name: string; hourly_rate: number }>
  serviceDefaults: Record<string, { marginPct: number; commissionPct: number; negotiationBufferPct: number }>
  clients: Array<{ id: string; name: string }>
}

// ── Default stage templates ────────────────────────────────────────────────

const WEBSITE_TEMPLATE: Omit<StageRow, "id">[] = [
  { stageName: "Discovery & Pre-Work",  roleName: "Sales & Marketing",  hrsPerPerson: 8,  numPeople: 1, hourlyRate: 300, templateEligible: false, hoursReductionPct: 0 },
  { stageName: "Planning & Sitemap",    roleName: "Project Management", hrsPerPerson: 12, numPeople: 1, hourlyRate: 300, templateEligible: true,  hoursReductionPct: 50 },
  { stageName: "UX Research",           roleName: "Design Lead",        hrsPerPerson: 20, numPeople: 1, hourlyRate: 400, templateEligible: false, hoursReductionPct: 0 },
  { stageName: "Concept / Wireframing", roleName: "Design Lead",        hrsPerPerson: 32, numPeople: 1, hourlyRate: 400, templateEligible: true,  hoursReductionPct: 60 },
  { stageName: "UI Design (Detailing)", roleName: "Designer (Support)", hrsPerPerson: 40, numPeople: 2, hourlyRate: 350, templateEligible: true,  hoursReductionPct: 40 },
  { stageName: "Front-End Development",roleName: "Engineer/Developer",  hrsPerPerson: 60, numPeople: 1, hourlyRate: 300, templateEligible: false, hoursReductionPct: 0 },
  { stageName: "CMS / Integration",     roleName: "Engineer/Developer", hrsPerPerson: 24, numPeople: 1, hourlyRate: 300, templateEligible: true,  hoursReductionPct: 70 },
  { stageName: "QA & Handover",         roleName: "Project Management", hrsPerPerson: 16, numPeople: 1, hourlyRate: 300, templateEligible: false, hoursReductionPct: 0 },
  { stageName: "Finalisation & Launch", roleName: "Design Lead",        hrsPerPerson: 8,  numPeople: 1, hourlyRate: 400, templateEligible: false, hoursReductionPct: 0 },
]

const ROLE_NAMES = [
  "Sales & Marketing",
  "Project Management",
  "Design Lead",
  "Designer (Support)",
  "Engineer/Developer",
  "Content Writer",
  "Photographer",
  "Video Editor",
]

const SERVICE_TYPES = [
  { value: "WEBSITE_DESIGN",   label: "Website Design" },
  { value: "WEB_APP",          label: "Web App" },
  { value: "UI_UX_DESIGN",     label: "UI/UX Design" },
  { value: "BRAND_IDENTITY",   label: "Brand Identity" },
  { value: "COLLATERALS",      label: "Collaterals" },
  { value: "INDUSTRIAL_DESIGN",label: "Industrial Design" },
]

function uid() { return Math.random().toString(36).slice(2) }

function makeStageFromTemplate(t: Omit<StageRow, "id">): StageRow {
  return { ...t, id: uid() }
}

// ── Sortable Stage Row ──────────────────────────────────────────────────────

function SortableStageRow({
  stage,
  globalRates,
  onChange,
  onDelete,
  locked,
}: {
  stage: StageRow
  globalRates: ProjectEditorProps["globalRates"]
  onChange: (id: string, field: keyof StageRow, value: string | number | boolean) => void
  onDelete: (id: string) => void
  locked: boolean
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: stage.id })
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1 }

  const totalHours = stage.hrsPerPerson * stage.numPeople
  const stageCost = totalHours * stage.hourlyRate

  function handleRoleChange(roleName: string) {
    const matched = globalRates.find((r) => r.role_name === roleName)
    onChange(stage.id, "roleName", roleName)
    if (matched) onChange(stage.id, "hourlyRate", matched.hourly_rate)
  }

  return (
    <tr ref={setNodeRef} style={style} className="border-b border-border/30 group hover:bg-muted/20 transition-colors">
      {/* Drag handle */}
      <td className="w-8 px-1">
        {!locked && (
          <button {...attributes} {...listeners} className="cursor-grab active:cursor-grabbing text-muted-foreground/30 hover:text-muted-foreground p-1 touch-none">
            <GripVertical className="h-4 w-4" />
          </button>
        )}
      </td>

      {/* Stage Name — BLUE editable */}
      <td className="px-2 py-1.5 min-w-[180px]">
        <Input
          fieldType={locked ? "black" : "blue"}
          value={stage.stageName}
          onChange={(e) => onChange(stage.id, "stageName", e.target.value)}
          disabled={locked}
          className="text-sm h-8"
          placeholder="Stage name…"
        />
      </td>

      {/* Role — BLUE editable dropdown */}
      <td className="px-2 py-1.5 min-w-[180px]">
        {locked ? (
          <span className="field-black px-2 py-1 rounded text-xs">{stage.roleName || "—"}</span>
        ) : (
          <Select value={stage.roleName} onValueChange={handleRoleChange}>
            <SelectTrigger className="h-8 text-sm field-blue border-[hsl(217_91%_60%)] bg-[hsl(217_91%_60%/0.08)] text-[hsl(217_91%_60%)]">
              <SelectValue placeholder="Select role…" />
            </SelectTrigger>
            <SelectContent>
              {ROLE_NAMES.map((r) => (
                <SelectItem key={r} value={r}>{r}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </td>

      {/* Hrs/Person — BLUE */}
      <td className="px-2 py-1.5 w-24">
        <Input
          fieldType={locked ? "black" : "blue"}
          type="number" min={0} step={0.5}
          value={stage.hrsPerPerson}
          onChange={(e) => onChange(stage.id, "hrsPerPerson", parseFloat(e.target.value) || 0)}
          disabled={locked}
          className="text-sm h-8 text-center"
        />
      </td>

      {/* # People — BLUE */}
      <td className="px-2 py-1.5 w-20">
        <Input
          fieldType={locked ? "black" : "blue"}
          type="number" min={1} step={1}
          value={stage.numPeople}
          onChange={(e) => onChange(stage.id, "numPeople", parseInt(e.target.value) || 1)}
          disabled={locked}
          className="text-sm h-8 text-center"
        />
      </td>

      {/* Total Hours — BLACK formula */}
      <td className="px-2 py-1.5 w-24 text-center">
        <span className="field-black px-2 py-1 rounded text-xs font-mono font-semibold">
          {totalHours.toFixed(0)}
        </span>
      </td>

      {/* Hourly Rate — GREEN (linked from Rate Card) */}
      <td className="px-2 py-1.5 w-28 text-right">
        <span className="field-green px-2 py-1 rounded text-xs font-mono">
          ₹{stage.hourlyRate.toLocaleString("en-IN")}
        </span>
      </td>

      {/* Stage Cost — BLACK formula */}
      <td className="px-2 py-1.5 w-32 text-right">
        <span className="field-black px-2 py-1 rounded text-xs font-mono font-semibold">
          ₹{stageCost.toLocaleString("en-IN")}
        </span>
      </td>

      {/* Delete */}
      <td className="px-2 py-1.5 w-10">
        {!locked && (
          <button
            onClick={() => onDelete(stage.id)}
            className="text-muted-foreground/30 hover:text-destructive transition-colors p-1 opacity-0 group-hover:opacity-100"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </td>
    </tr>
  )
}

// ── Pricing Waterfall (Panel 3) ────────────────────────────────────────────

function PricingWaterfallPanel({
  result,
  profitMarginPct, commissionPct, negotiationBufferPct,
  useCustom, pricingLocked,
  defaultMargin, defaultCommission, defaultBuffer,
  onMarginChange, onCommissionChange, onBufferChange, onToggleCustom,
}: {
  result: PricingResult
  profitMarginPct: number
  commissionPct: number
  negotiationBufferPct: number
  useCustom: boolean
  pricingLocked: boolean
  defaultMargin: number
  defaultCommission: number
  defaultBuffer: number
  onMarginChange: (v: number) => void
  onCommissionChange: (v: number) => void
  onBufferChange: (v: number) => void
  onToggleCustom: () => void
}) {
  const w = result.waterfall
  const isQuotedBelowFloor = w.quotedPrice < w.floorPrice

  const rows = [
    { label: "Direct Labour Cost",          value: w.directLabourCost,      type: "black" as const, bold: false },
    { label: `Profit Margin (${profitMarginPct}%)`, value: w.profitMarginAmount, type: "yellow" as const, bold: false, pct: profitMarginPct, field: "margin" as const },
    { label: "Project Base Cost",            value: w.projectBaseCost,       type: "black" as const, bold: false },
    { label: `Commission (${commissionPct}%)`,      value: w.commissionAmount,   type: "yellow" as const, bold: false, pct: commissionPct, field: "commission" as const },
    { label: "Final Cost Before Negotiation",value: w.finalCostBeforeNeg,    type: "black" as const, bold: true  },
    { label: `Negotiation Buffer (${negotiationBufferPct}%)`, value: w.quotedPrice - w.finalCostBeforeNeg, type: "yellow" as const, bold: false, pct: negotiationBufferPct, field: "buffer" as const },
    { label: "🎯 Quoted Price to Client",    value: w.quotedPrice,           type: "black" as const, bold: true  },
  ]

  return (
    <div className="space-y-4">
      {/* Custom override toggle */}
      <div className="flex items-center justify-between p-3 rounded-lg border border-border/50 bg-muted/20">
        <div>
          <p className="text-sm font-medium">Per-Project Override</p>
          <p className="text-xs text-muted-foreground">Override default margin/commission/buffer for this project</p>
        </div>
        <button onClick={onToggleCustom} disabled={pricingLocked} className="text-muted-foreground hover:text-foreground transition-colors">
          {useCustom ? <ToggleRight className="h-6 w-6 text-primary" /> : <ToggleLeft className="h-6 w-6" />}
        </button>
        {useCustom && (
          <Badge variant="warning" className="ml-2 text-[10px]">Custom</Badge>
        )}
      </div>

      {/* Waterfall Table */}
      <div className="rounded-xl border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/30">
              <th className="text-left px-4 py-2.5 text-muted-foreground font-medium">Step</th>
              <th className="text-center px-4 py-2.5 text-muted-foreground font-medium w-32">%</th>
              <th className="text-right px-4 py-2.5 text-muted-foreground font-medium w-44">Amount (₹)</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i} className={`border-b border-border/30 ${row.bold ? "bg-muted/30" : ""}`}>
                <td className={`px-4 py-2.5 ${row.bold ? "font-semibold" : ""}`}>{row.label}</td>
                <td className="px-4 py-2.5 text-center">
                  {"field" in row && row.field ? (
                    useCustom && !pricingLocked ? (
                      <div className="flex items-center justify-center">
                        <div className="relative w-20">
                          <Input
                            fieldType="yellow"
                            type="number" min={0} max={100} step={0.5}
                            value={"field" in row && row.field === "margin" ? profitMarginPct : "field" in row && row.field === "commission" ? commissionPct : negotiationBufferPct}
                            onChange={(e) => {
                              const v = parseFloat(e.target.value) || 0
                              if (row.field === "margin") onMarginChange(v)
                              else if (row.field === "commission") onCommissionChange(v)
                              else onBufferChange(v)
                            }}
                            className="h-7 text-xs text-center pr-5"
                          />
                          <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-[hsl(38_92%_50%)]">%</span>
                        </div>
                      </div>
                    ) : (
                      <span className="field-yellow px-2 py-0.5 rounded text-xs">{row.pct}%</span>
                    )
                  ) : null}
                </td>
                <td className="px-4 py-2.5 text-right font-mono">
                  <span className={`${row.bold ? "text-base font-bold text-foreground" : "field-black px-2 py-0.5 rounded text-xs"}`}>
                    {formatINR(row.value)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Floor Price */}
      <div className={`flex items-center justify-between p-3 rounded-lg border ${isQuotedBelowFloor ? "border-destructive/40 bg-destructive/10" : "border-border/50 bg-muted/20"}`}>
        <div className="flex items-center gap-2">
          {isQuotedBelowFloor && <AlertTriangle className="h-4 w-4 text-destructive" />}
          <div>
            <p className="text-sm font-medium">Floor Price (minimum acceptable)</p>
            <p className="text-xs text-muted-foreground">= Final Cost Before Negotiation</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-lg font-bold font-mono">{formatINR(w.floorPrice)}</p>
          {isQuotedBelowFloor && (
            <p className="text-xs text-destructive font-medium">⚠️ Quoted price is below floor!</p>
          )}
        </div>
      </div>
    </div>
  )
}

// ── Role Rollup (Panel 4) ───────────────────────────────────────────────────

function RoleRollupPanel({ result }: { result: PricingResult }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          {result.hoursMatch ? (
            <CheckCircle2 className="h-4 w-4 text-[hsl(142_71%_45%)]" />
          ) : (
            <XCircle className="h-4 w-4 text-destructive" />
          )}
          <span className="text-sm">Hours match stage plan?</span>
          <Badge variant={result.hoursMatch ? "success" : "danger"}>
            {result.hoursMatch ? "✓ Match" : "✗ Mismatch"}
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          {result.costMatches ? (
            <CheckCircle2 className="h-4 w-4 text-[hsl(142_71%_45%)]" />
          ) : (
            <XCircle className="h-4 w-4 text-destructive" />
          )}
          <span className="text-sm">Cost matches direct cost?</span>
          <Badge variant={result.costMatches ? "success" : "danger"}>
            {result.costMatches ? "✓ Match" : "✗ Mismatch"}
          </Badge>
        </div>
      </div>

      <div className="rounded-xl border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/30">
              <th className="text-left px-4 py-2.5 text-muted-foreground font-medium">Role</th>
              <th className="text-center px-4 py-2.5 text-muted-foreground font-medium">Total Hours</th>
              <th className="text-right px-4 py-2.5 text-muted-foreground font-medium">Hourly Rate</th>
              <th className="text-right px-4 py-2.5 text-muted-foreground font-medium">Total Cost</th>
              <th className="text-center px-4 py-2.5 text-muted-foreground font-medium">% of Direct Cost</th>
            </tr>
          </thead>
          <tbody>
            {result.roleRollup.map((row, i) => (
              <tr key={i} className="border-b border-border/30 hover:bg-muted/20 transition-colors">
                <td className="px-4 py-2.5 font-medium">{row.roleName}</td>
                <td className="px-4 py-2.5 text-center font-mono">
                  <span className="field-black px-2 py-0.5 rounded text-xs">{row.totalHours.toFixed(0)}</span>
                </td>
                <td className="px-4 py-2.5 text-right font-mono">
                  <span className="field-green px-2 py-0.5 rounded text-xs">₹{row.hourlyRate.toLocaleString("en-IN")}</span>
                </td>
                <td className="px-4 py-2.5 text-right font-mono">
                  <span className="field-black px-2 py-0.5 rounded text-xs">{formatINR(row.totalCost)}</span>
                </td>
                <td className="px-4 py-2.5 text-center">
                  <div className="flex items-center gap-2 justify-center">
                    <div className="h-1.5 w-20 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full transition-all duration-500"
                        style={{ width: `${Math.min(row.pctOfDirectCost, 100)}%` }}
                      />
                    </div>
                    <span className="field-black px-1.5 py-0.5 rounded text-xs w-12 text-center">
                      {row.pctOfDirectCost.toFixed(1)}%
                    </span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-border bg-muted/40 font-semibold">
              <td className="px-4 py-2.5">TOTAL</td>
              <td className="px-4 py-2.5 text-center font-mono">{result.totalHours.toFixed(0)} hrs</td>
              <td />
              <td className="px-4 py-2.5 text-right font-mono">{formatINR(result.waterfall.directLabourCost)}</td>
              <td className="px-4 py-2.5 text-center">100%</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  )
}

// ── Main ProjectEditor ─────────────────────────────────────────────────────

export function ProjectEditor({
  projectId,
  initialData,
  globalRates,
  serviceDefaults,
  clients,
}: ProjectEditorProps) {
  const router = useRouter()
  const isNew = !projectId

  const defaultSvcDefaults = serviceDefaults["WEBSITE_DESIGN"] ?? { marginPct: 40, commissionPct: 10, negotiationBufferPct: 20 }

  // ── State ────────────────────────────────────────────────────────────────
  const [name, setName] = useState(initialData?.name ?? "")
  const [clientId, setClientId] = useState(initialData?.clientId ?? "")
  const [serviceType, setServiceType] = useState(initialData?.serviceType ?? "WEBSITE_DESIGN")
  const [stages, setStages] = useState<StageRow[]>(
    initialData?.stages ?? WEBSITE_TEMPLATE.map(makeStageFromTemplate)
  )
  const [profitMarginPct, setProfitMarginPct] = useState(initialData?.profitMarginPct ?? defaultSvcDefaults.marginPct)
  const [commissionPct, setCommissionPct] = useState(initialData?.commissionPct ?? defaultSvcDefaults.commissionPct)
  const [negotiationBufferPct, setNegotiationBufferPct] = useState(initialData?.negotiationBufferPct ?? defaultSvcDefaults.negotiationBufferPct)
  const [useCustomPricing, setUseCustomPricing] = useState(initialData?.useCustomPricing ?? false)
  const [pricingLocked, setPricingLocked] = useState(initialData?.pricingLocked ?? false)

  const [saving, setSaving] = useState(false)
  const [savedAt, setSavedAt] = useState<Date | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const autoSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // ── Live Pricing Calculation ─────────────────────────────────────────────
  const pricingResult = calculateFullProject(stages, profitMarginPct, commissionPct, negotiationBufferPct)

  // ── Service type change → reset defaults ─────────────────────────────────
  useEffect(() => {
    if (!useCustomPricing) {
      const defs = serviceDefaults[serviceType] ?? defaultSvcDefaults
      setProfitMarginPct(defs.marginPct)
      setCommissionPct(defs.commissionPct)
      setNegotiationBufferPct(defs.negotiationBufferPct)
    }
  }, [serviceType, useCustomPricing])

  // ── Auto-save ────────────────────────────────────────────────────────────
  const triggerAutoSave = useCallback(() => {
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current)
    autoSaveTimer.current = setTimeout(() => {
      if (!isNew) handleSave(true)
    }, 30_000)
  }, [isNew])

  useEffect(() => { triggerAutoSave() }, [stages, profitMarginPct, commissionPct, negotiationBufferPct])

  // ── Stage CRUD ───────────────────────────────────────────────────────────
  const handleStageChange = useCallback((id: string, field: keyof StageRow, value: string | number | boolean) => {
    setStages((prev) => prev.map((s) => s.id === id ? { ...s, [field]: value } : s))
  }, [])

  const handleAddStage = useCallback(() => {
    const defaultRate = globalRates.find((r) => r.role_name === "Designer (Support)")?.hourly_rate ?? 350
    setStages((prev) => [...prev, {
      id: uid(),
      stageName: `Stage ${prev.length + 1}`,
      roleName: "Designer (Support)",
      hrsPerPerson: 0,
      numPeople: 1,
      hourlyRate: defaultRate,
      templateEligible: false,
      hoursReductionPct: 0,
    }])
  }, [globalRates])

  const handleDeleteStage = useCallback((id: string) => {
    setStages((prev) => prev.filter((s) => s.id !== id))
  }, [])

  const handleResetTemplate = useCallback(() => {
    const template = WEBSITE_TEMPLATE.map((t) => {
      const matched = globalRates.find((r) => r.role_name === t.roleName)
      return makeStageFromTemplate({ ...t, hourlyRate: matched?.hourly_rate ?? t.hourlyRate })
    })
    setStages(template)
  }, [globalRates])

  // ── DnD ──────────────────────────────────────────────────────────────────
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))

  function handleDragEnd(event: { active: { id: string }; over: { id: string } | null }) {
    const { active, over } = event
    if (over && active.id !== over.id) {
      setStages((items) => {
        const oldIdx = items.findIndex((i) => i.id === active.id)
        const newIdx = items.findIndex((i) => i.id === over.id)
        return arrayMove(items, oldIdx, newIdx)
      })
    }
  }

  // ── Save ─────────────────────────────────────────────────────────────────
  async function handleSave(isAutoSave = false) {
    if (pricingLocked && !isAutoSave) return
    setSaving(true)
    setSaveError(null)
    try {
      const payload = {
        name, clientId, serviceType,
        profitMarginPct, commissionPct, negotiationBufferPct,
        useCustomPricing,
        stages: stages.map((s, i) => ({ ...s, sortOrder: i })),
        pricing: pricingResult.waterfall,
      }
      const res = await fetch(
        isNew ? "/api/projects" : `/api/projects/${projectId}`,
        {
          method: isNew ? "POST" : "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      )
      if (!res.ok) throw new Error(await res.text())
      const data = await res.json()
      if (isNew) router.push(`/dashboard/projects/${data.id}/edit`)
      setSavedAt(new Date())
    } catch (e: unknown) {
      setSaveError(e instanceof Error ? e.message : "Save failed")
    } finally {
      setSaving(false)
    }
  }

  async function handleLockToggle() {
    if (!pricingLocked) {
      // Locking — save a version snapshot first
      await handleSave()
      await fetch(`/api/projects/${projectId}/lock`, { method: "POST" })
      setPricingLocked(true)
    } else {
      setPricingLocked(false)
    }
  }

  const svcDefs = serviceDefaults[serviceType] ?? defaultSvcDefaults

  return (
    <div className="max-w-7xl mx-auto space-y-4 animate-fade-in">
      {/* ── Header ── */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex-1 min-w-0">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Project name…"
            fieldType="blue"
            className="text-xl font-semibold h-11 max-w-lg"
            id="project-name"
          />
          <p className="text-xs text-muted-foreground mt-1.5">
            {isNew ? "New project" : `Project ID: ${projectId}`}
            {savedAt && ` · Auto-saved ${savedAt.toLocaleTimeString("en-IN")}`}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {pricingLocked ? (
            <Badge variant="warning" className="gap-1"><Lock className="h-3 w-3" /> Pricing Locked</Badge>
          ) : null}
          <Button variant="outline" size="sm" onClick={handleLockToggle} disabled={isNew}>
            {pricingLocked ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
            {pricingLocked ? "Unlock" : "Lock Pricing"}
          </Button>
          <Button onClick={() => handleSave(false)} disabled={saving || pricingLocked} size="sm">
            {saving ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            {saving ? "Saving…" : "Save"}
          </Button>
        </div>
      </div>

      {saveError && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{saveError}</div>
      )}

      {/* ── Project Meta ── */}
      <Card>
        <CardContent className="pt-4">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="client-select" className="text-xs">Client</Label>
              <Select value={clientId} onValueChange={setClientId}>
                <SelectTrigger id="client-select" className="h-8 text-sm field-blue border-[hsl(217_91%_60%)] bg-[hsl(217_91%_60%/0.08)] text-[hsl(217_91%_60%)]">
                  <SelectValue placeholder="Select client…" />
                </SelectTrigger>
                <SelectContent>
                  {clients.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="service-select" className="text-xs">Service Type</Label>
              <Select value={serviceType} onValueChange={setServiceType}>
                <SelectTrigger id="service-select" className="h-8 text-sm field-blue border-[hsl(217_91%_60%)] bg-[hsl(217_91%_60%/0.08)] text-[hsl(217_91%_60%)]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SERVICE_TYPES.map((st) => (
                    <SelectItem key={st.value} value={st.value}>{st.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Quoted Price</Label>
              <div className="h-8 flex items-center">
                <span className="text-lg font-bold font-mono text-primary">
                  {formatINR(pricingResult.waterfall.quotedPrice)}
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ── 4-Panel Tabs ── */}
      <Tabs defaultValue="stages">
        <TabsList className="w-full justify-start bg-muted/30 border border-border/50">
          <TabsTrigger value="stages">📋 Panel 2: Stage Plan</TabsTrigger>
          <TabsTrigger value="waterfall">💰 Panel 3: Pricing Waterfall</TabsTrigger>
          <TabsTrigger value="rollup">🔍 Panel 4: Role Rollup</TabsTrigger>
        </TabsList>

        {/* ── Panel 2: Stage-Wise Table ── */}
        <TabsContent value="stages">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base">Stage-Wise Time & Cost Table</CardTitle>
                  <CardDescription>
                    {pricingResult.totalHours.toFixed(0)} total hours ·
                    Direct Labour Cost: <strong className="text-foreground">{formatINR(pricingResult.waterfall.directLabourCost)}</strong>
                  </CardDescription>
                </div>
                <div className="flex gap-2">
                  {!pricingLocked && (
                    <>
                      <Button variant="outline" size="sm" onClick={handleResetTemplate}>
                        <RefreshCw className="h-3.5 w-3.5" /> Reset to Template
                      </Button>
                      <Button size="sm" onClick={handleAddStage}>
                        <Plus className="h-3.5 w-3.5" /> Add Stage
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd as any}>
                  <SortableContext items={stages.map((s) => s.id)} strategy={verticalListSortingStrategy}>
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border bg-muted/30">
                          <th className="w-8" />
                          <th className="text-left px-2 py-2.5 text-muted-foreground font-medium">Stage Name <span className="text-[hsl(217_91%_60%)] text-[10px]">BLUE</span></th>
                          <th className="text-left px-2 py-2.5 text-muted-foreground font-medium">Role <span className="text-[hsl(217_91%_60%)] text-[10px]">BLUE</span></th>
                          <th className="text-center px-2 py-2.5 text-muted-foreground font-medium">Hrs/Person <span className="text-[hsl(217_91%_60%)] text-[10px]">BLUE</span></th>
                          <th className="text-center px-2 py-2.5 text-muted-foreground font-medium"># People <span className="text-[hsl(217_91%_60%)] text-[10px]">BLUE</span></th>
                          <th className="text-center px-2 py-2.5 text-muted-foreground font-medium">Total Hrs <span className="text-muted-foreground/50 text-[10px]">BLACK</span></th>
                          <th className="text-right px-2 py-2.5 text-muted-foreground font-medium">Rate <span className="text-[hsl(142_71%_45%)] text-[10px]">GREEN</span></th>
                          <th className="text-right px-2 py-2.5 text-muted-foreground font-medium">Stage Cost <span className="text-muted-foreground/50 text-[10px]">BLACK</span></th>
                          <th className="w-10" />
                        </tr>
                      </thead>
                      <tbody>
                        {stages.map((stage) => (
                          <SortableStageRow
                            key={stage.id}
                            stage={stage}
                            globalRates={globalRates}
                            onChange={handleStageChange}
                            onDelete={handleDeleteStage}
                            locked={pricingLocked}
                          />
                        ))}
                        {stages.length === 0 && (
                          <tr>
                            <td colSpan={9} className="text-center py-12 text-muted-foreground text-sm">
                              No stages yet.{" "}
                              <button className="text-primary hover:underline" onClick={handleAddStage}>Add a stage</button>
                              {" "}or{" "}
                              <button className="text-primary hover:underline" onClick={handleResetTemplate}>load template.</button>
                            </td>
                          </tr>
                        )}
                      </tbody>
                      <tfoot>
                        <tr className="border-t border-border bg-muted/40 font-semibold">
                          <td colSpan={4} className="px-3 py-2.5 text-sm text-muted-foreground">TOTAL</td>
                          <td className="px-2 py-2.5 text-center font-mono text-sm">
                            {stages.reduce((s, r) => s + r.numPeople, 0)}
                          </td>
                          <td className="px-2 py-2.5 text-center font-mono text-sm">
                            {pricingResult.totalHours.toFixed(0)} hrs
                          </td>
                          <td />
                          <td className="px-2 py-2.5 text-right font-mono text-sm">
                            {formatINR(pricingResult.waterfall.directLabourCost)}
                          </td>
                          <td />
                        </tr>
                      </tfoot>
                    </table>
                  </SortableContext>
                </DndContext>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Panel 3: Pricing Waterfall ── */}
        <TabsContent value="waterfall">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Pricing Waterfall</CardTitle>
              <CardDescription>
                Live auto-calculated from stage costs. Floor price = minimum acceptable quote.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <PricingWaterfallPanel
                result={pricingResult}
                profitMarginPct={profitMarginPct}
                commissionPct={commissionPct}
                negotiationBufferPct={negotiationBufferPct}
                useCustom={useCustomPricing}
                pricingLocked={pricingLocked}
                defaultMargin={svcDefs.marginPct}
                defaultCommission={svcDefs.commissionPct}
                defaultBuffer={svcDefs.negotiationBufferPct}
                onMarginChange={setProfitMarginPct}
                onCommissionChange={setCommissionPct}
                onBufferChange={setNegotiationBufferPct}
                onToggleCustom={() => setUseCustomPricing((p) => !p)}
              />
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Panel 4: Role Rollup ── */}
        <TabsContent value="rollup">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Role-Wise Hours & Cost Rollup</CardTitle>
              <CardDescription>
                Read-only audit table. Validates that role totals match stage plan.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <RoleRollupPanel result={pricingResult} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
