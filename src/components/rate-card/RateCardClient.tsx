"use client"

import { useState, useCallback } from "react"
import { Save, AlertTriangle, Info, RefreshCw, CheckCircle2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { formatINR } from "@/lib/pricing"

// ── Types ──────────────────────────────────────────────────────

interface GlobalRate {
  id: string
  role_name: string
  hourly_rate: number
  sort_order: number
}

interface ServiceRate {
  id: string
  service_type: string
  role_name: string
  hourly_rate: number
  margin_pct: number
  commission_pct: number
  negotiation_buffer_pct: number
}

interface RateCardClientProps {
  globalRates: GlobalRate[]
  serviceRates: ServiceRate[]
  activeProjectCount: number
}

// ── Field Legend ───────────────────────────────────────────────

function FieldLegend() {
  return (
    <div className="flex flex-wrap gap-3 text-xs">
      {[
        { cls: "field-blue",   label: "Editable Input",         desc: "BLUE" },
        { cls: "field-black",  label: "Formula / Read-only",    desc: "BLACK" },
        { cls: "field-green",  label: "Linked from Rate Card",  desc: "GREEN" },
        { cls: "field-yellow", label: "Key Assumption",         desc: "YELLOW" },
      ].map(({ cls, label, desc }) => (
        <div key={desc} className="flex items-center gap-1.5">
          <div className={`w-5 h-5 rounded border ${cls} shrink-0`} />
          <span className="text-muted-foreground">
            <strong className="text-foreground">{desc}</strong> = {label}
          </span>
        </div>
      ))}
    </div>
  )
}

// ── Service Type Display Names ─────────────────────────────────

const SERVICE_LABELS: Record<string, string> = {
  WEBSITE_DESIGN:   "Website Design",
  WEB_APP:          "Web App",
  UI_UX_DESIGN:     "UI/UX Design",
  BRAND_IDENTITY:   "Brand Identity",
  COLLATERALS:      "Collaterals",
  INDUSTRIAL_DESIGN:"Industrial Design",
}

// ── Main Component ─────────────────────────────────────────────

export function RateCardClient({ globalRates, serviceRates, activeProjectCount }: RateCardClientProps) {
  const [rates, setRates] = useState<GlobalRate[]>(globalRates)
  const [svcRates, setSvcRates] = useState<ServiceRate[]>(serviceRates)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleRateChange = useCallback((id: string, value: string) => {
    setRates((prev) =>
      prev.map((r) => (r.id === id ? { ...r, hourly_rate: parseFloat(value) || 0 } : r))
    )
    setSaved(false)
  }, [])

  const handleSvcChange = useCallback((id: string, field: keyof ServiceRate, value: string) => {
    setSvcRates((prev) =>
      prev.map((r) => (r.id === id ? { ...r, [field]: parseFloat(value) || 0 } : r))
    )
    setSaved(false)
  }, [])

  async function handleSave() {
    setSaving(true)
    setError(null)
    try {
      const res = await fetch("/api/rate-card", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ globalRates: rates, serviceRates: svcRates }),
      })
      if (!res.ok) throw new Error(await res.text())
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Save failed")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fade-in">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Rate Card</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Global pricing settings — Director only. Changes affect all new projects.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {saved && (
            <div className="flex items-center gap-1.5 text-sm text-[hsl(142_71%_45%)] animate-fade-in">
              <CheckCircle2 className="h-4 w-4" /> Saved
            </div>
          )}
          <Button onClick={handleSave} disabled={saving}>
            {saving ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {saving ? "Saving…" : "Save Changes"}
          </Button>
        </div>
      </div>

      {/* Field Legend */}
      <FieldLegend />

      {/* Active Projects Warning */}
      {activeProjectCount > 0 && (
        <div className="flex items-start gap-3 rounded-lg border border-[hsl(38_92%_50%/0.3)] bg-[hsl(38_92%_50%/0.08)] p-4">
          <AlertTriangle className="h-4 w-4 text-[hsl(38_92%_50%)] shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-[hsl(38_92%_60%)]">
              {activeProjectCount} active project{activeProjectCount !== 1 ? "s" : ""} will be affected
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Saving will update hourly rates for all new stages. Locked projects are unaffected.
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3">
          <p className="text-sm text-destructive">{error}</p>
        </div>
      )}

      {/* ── Global Hourly Rates ── */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Global Hourly Rates</CardTitle>
          <CardDescription>
            These rates are pulled automatically (GREEN) into all project stage tables.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/50">
                  <th className="text-left py-2 px-3 text-muted-foreground font-medium">Role</th>
                  <th className="text-right py-2 px-3 text-muted-foreground font-medium w-52">Hourly Rate (₹)</th>
                  <th className="text-right py-2 px-3 text-muted-foreground font-medium w-40">Monthly (160 hrs)</th>
                </tr>
              </thead>
              <tbody>
                {rates.map((rate) => (
                  <tr key={rate.id} className="border-b border-border/30 hover:bg-muted/20 transition-colors">
                    <td className="py-2 px-3 font-medium">{rate.role_name}</td>
                    <td className="py-2 px-3">
                      <div className="flex justify-end">
                        <div className="relative w-36">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[hsl(217_91%_60%)] text-xs font-medium">₹</span>
                          <Input
                            fieldType="blue"
                            type="number"
                            min={0}
                            step={50}
                            value={rate.hourly_rate}
                            onChange={(e) => handleRateChange(rate.id, e.target.value)}
                            className="pl-7 text-right"
                            id={`rate-${rate.id}`}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="py-2 px-3 text-right">
                      <span className="field-black px-3 py-1 rounded text-xs font-mono">
                        {formatINR(rate.hourly_rate * 160)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* ── Per-Service Defaults ── */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Per-Service Default Percentages</CardTitle>
          <CardDescription>
            These are YELLOW fields — key assumptions. Review before relying on them.
            Commission and Buffer can be overridden per-project.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/50">
                  <th className="text-left py-2 px-3 text-muted-foreground font-medium">Service Type</th>
                  <th className="text-center py-2 px-3 text-muted-foreground font-medium">Margin %</th>
                  <th className="text-center py-2 px-3 text-muted-foreground font-medium">Commission %</th>
                  <th className="text-center py-2 px-3 text-muted-foreground font-medium">Negotiation Buffer %</th>
                </tr>
              </thead>
              <tbody>
                {svcRates.map((svc) => (
                  <tr key={svc.id} className="border-b border-border/30 hover:bg-muted/20 transition-colors">
                    <td className="py-2 px-3 font-medium">
                      {SERVICE_LABELS[svc.service_type] ?? svc.service_type}
                    </td>
                    {(["margin_pct", "commission_pct", "negotiation_buffer_pct"] as const).map((field) => (
                      <td key={field} className="py-2 px-3">
                        <div className="flex justify-center">
                          <div className="relative w-24">
                            <Input
                              fieldType="yellow"
                              type="number"
                              min={0}
                              max={100}
                              step={0.5}
                              value={svc[field]}
                              onChange={(e) => handleSvcChange(svc.id, field, e.target.value)}
                              className="pr-7 text-center"
                              id={`svc-${svc.id}-${field}`}
                            />
                            <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-[hsl(38_92%_50%)]">%</span>
                          </div>
                        </div>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex items-start gap-2 text-xs text-muted-foreground">
            <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
            <span>
              Brand Identity margin is tier-based (6 collaterals = 40%, 8 = 30%, 16 = 30%, 40 = 20%).
              The % shown is the default for new projects — it will be adjusted automatically by collateral count.
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Bottom save */}
      <div className="flex justify-end pb-6">
        <Button onClick={handleSave} disabled={saving} size="lg">
          {saving ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {saving ? "Saving…" : "Save Rate Card"}
        </Button>
      </div>
    </div>
  )
}
