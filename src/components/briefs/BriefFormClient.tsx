"use client"

import { useState, useCallback, useEffect, useRef } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Loader2, CheckCircle2, ChevronRight, ChevronLeft, FileText, Download } from "lucide-react"
import { cn } from "@/lib/utils"
import { formatINR } from "@/lib/pricing"

interface Project { id: string; name: string; service_type: string; quoted_price: number; client_id: string | null }
interface Client  { id: string; name: string; contact_person?: string; email?: string; phone?: string; location?: string; gst_number?: string }
interface Brief   { id?: string; client_requirement_json?: any; scope_json?: any; pricing_snapshot_json?: any; timeline_json?: any; notes_json?: any; lead_status?: string }

interface Props {
  projects: Project[]; clients: Client[]
  initialProjectId: string | null; existingBrief: Brief | null
}

const SECTIONS = ["Client & Project", "Requirements", "Scope", "Timeline", "Pricing Snapshot", "Notes & Status"]

const LEAD_STATUS_OPTIONS = ["HOT", "WARM", "COLD", "LOST"]

function TA({ label, value, onChange, rows = 3, placeholder }: { label: string; value: string; onChange: (v: string) => void; rows?: number; placeholder?: string }) {
  return (
    <div>
      <label className="block text-xs font-medium mb-1.5 text-muted-foreground">{label}</label>
      <textarea
        value={value}
        onChange={e => onChange(e.target.value)}
        rows={rows}
        placeholder={placeholder}
        className="w-full text-sm rounded-md border border-border/50 bg-background px-3 py-2 focus:outline-none focus:ring-1 focus:ring-primary resize-none"
      />
    </div>
  )
}

function FI({ label, value, onChange, type = "text", placeholder }: { label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string }) {
  return (
    <div>
      <label className="block text-xs font-medium mb-1.5 text-muted-foreground">{label}</label>
      <Input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="text-sm"
      />
    </div>
  )
}

export function BriefFormClient({ projects, clients, initialProjectId, existingBrief }: Props) {
  const [step, setStep] = useState(0)
  const [saving, setSaving]       = useState(false)
  const [saved, setSaved]         = useState(false)
  const [projectId, setProjectId] = useState(initialProjectId ?? "")
  const autoSaveRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const [clientId, setClientId]   = useState(() => {
    if (initialProjectId) {
      const proj = projects.find(p => p.id === initialProjectId)
      return proj?.client_id ?? ""
    }
    return ""
  })

  const existing = existingBrief

  // ── Section state ─────────────────────────────────────────
  const [clientReq, setClientReq] = useState<{
    brand_background: string; target_audience: string; core_message: string; reference_links: string
  }>(existing?.client_requirement_json ?? { brand_background: "", target_audience: "", core_message: "", reference_links: "" })

  const [scope, setScope] = useState<{
    deliverables: string; exclusions: string; revision_rounds: string; file_formats: string
  }>(existing?.scope_json ?? { deliverables: "", exclusions: "", revision_rounds: "2", file_formats: "AI, PDF, PNG" })

  const [timeline, setTimeline] = useState<{
    kickoff_date: string; concept_due: string; design_due: string; final_due: string; milestones: string
  }>(existing?.timeline_json ?? { kickoff_date: "", concept_due: "", design_due: "", final_due: "", milestones: "" })

  const [notes, setNotes] = useState<{
    internal_notes: string; special_instructions: string; lead_status: string
  }>(existing?.notes_json ?? { internal_notes: "", special_instructions: "", lead_status: "WARM" })

  const selectedProject = projects.find(p => p.id === projectId)
  const selectedClient  = clients.find(c => c.id === clientId)

  // Auto-fill client when project changes
  const onProjectChange = (pid: string) => {
    setProjectId(pid)
    const proj = projects.find(p => p.id === pid)
    if (proj?.client_id) setClientId(proj.client_id)
  }

  const saveBrief = async () => {
    if (!projectId || !clientId) return
    setSaving(true)
    const res = await fetch("/api/briefs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        projectId, clientId,
        clientRequirementJson: clientReq,
        scopeJson: scope,
        pricingSnapshotJson: selectedProject ? { quoted_price: selectedProject.quoted_price, service_type: selectedProject.service_type } : null,
        timelineJson: timeline,
        notesJson: notes,
        leadStatus: notes.lead_status,
      }),
    })
    if (res.ok) { setSaved(true); setTimeout(() => setSaved(false), 3000) }
    setSaving(false)
  }

  // ── Auto-save every 30 seconds when project + client are selected ──
  useEffect(() => {
    if (autoSaveRef.current) clearInterval(autoSaveRef.current)
    if (!projectId || !clientId) return
    autoSaveRef.current = setInterval(() => {
      saveBrief()
    }, 30_000)
    return () => {
      if (autoSaveRef.current) clearInterval(autoSaveRef.current)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, clientId])

  const downloadPDF = async () => {
    if (!projectId) return
    setSaving(true)
    const res = await fetch(`/api/briefs/${projectId}/pdf`)
    if (res.ok) {
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a"); a.href = url; a.download = `Brief-${selectedProject?.name ?? projectId}.pdf`; a.click()
      URL.revokeObjectURL(url)
    }
    setSaving(false)
  }

  const renderSection = () => {
    switch (step) {
      case 0: return (
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1.5 text-muted-foreground">Select Project *</label>
            <select value={projectId} onChange={e => onProjectChange(e.target.value)}
              className="w-full text-sm rounded-md border border-border/50 bg-background px-3 py-2 focus:outline-none focus:ring-1 focus:ring-primary">
              <option value="">— Select project —</option>
              {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1.5 text-muted-foreground">Client *</label>
            <select value={clientId} onChange={e => setClientId(e.target.value)}
              className="w-full text-sm rounded-md border border-border/50 bg-background px-3 py-2 focus:outline-none focus:ring-1 focus:ring-primary">
              <option value="">— Select client —</option>
              {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          {selectedClient && (
            <div className="p-3 rounded-lg bg-muted/30 text-xs space-y-1">
              <p className="font-semibold">{selectedClient.name}</p>
              {selectedClient.contact_person && <p className="text-muted-foreground">{selectedClient.contact_person}</p>}
              {selectedClient.email && <p className="text-muted-foreground">{selectedClient.email}</p>}
              {selectedClient.phone && <p className="text-muted-foreground">{selectedClient.phone}</p>}
              {selectedClient.location && <p className="text-muted-foreground">{selectedClient.location}</p>}
            </div>
          )}
        </div>
      )
      case 1: return (
        <div className="space-y-4">
          <TA label="Brand Background" value={clientReq.brand_background} onChange={v => setClientReq(p => ({ ...p, brand_background: v }))} rows={4} placeholder="Tell us about the brand, its history, values…" />
          <TA label="Target Audience" value={clientReq.target_audience} onChange={v => setClientReq(p => ({ ...p, target_audience: v }))} rows={3} placeholder="Who is this for? Demographics, psychographics…" />
          <TA label="Core Message" value={clientReq.core_message} onChange={v => setClientReq(p => ({ ...p, core_message: v }))} rows={3} placeholder="What should the audience feel/do?" />
          <FI label="Reference Links" value={clientReq.reference_links} onChange={v => setClientReq(p => ({ ...p, reference_links: v }))} placeholder="https://..." />
        </div>
      )
      case 2: return (
        <div className="space-y-4">
          <TA label="Deliverables" value={scope.deliverables} onChange={v => setScope(p => ({ ...p, deliverables: v }))} rows={5} placeholder="Logo suite, brand guidelines, stationery…" />
          <TA label="Exclusions" value={scope.exclusions} onChange={v => setScope(p => ({ ...p, exclusions: v }))} rows={3} placeholder="What is NOT included…" />
          <div className="grid grid-cols-2 gap-3">
            <FI label="Revision Rounds" value={scope.revision_rounds} onChange={v => setScope(p => ({ ...p, revision_rounds: v }))} placeholder="2" />
            <FI label="File Formats" value={scope.file_formats} onChange={v => setScope(p => ({ ...p, file_formats: v }))} placeholder="AI, PDF, PNG, SVG" />
          </div>
        </div>
      )
      case 3: return (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <FI label="Kickoff Date" value={timeline.kickoff_date} onChange={v => setTimeline(p => ({ ...p, kickoff_date: v }))} type="date" />
            <FI label="Concept Due" value={timeline.concept_due} onChange={v => setTimeline(p => ({ ...p, concept_due: v }))} type="date" />
            <FI label="Design Due" value={timeline.design_due} onChange={v => setTimeline(p => ({ ...p, design_due: v }))} type="date" />
            <FI label="Final Delivery" value={timeline.final_due} onChange={v => setTimeline(p => ({ ...p, final_due: v }))} type="date" />
          </div>
          <TA label="Milestone Notes" value={timeline.milestones} onChange={v => setTimeline(p => ({ ...p, milestones: v }))} rows={3} placeholder="Any special dates, events, or hard deadlines…" />
        </div>
      )
      case 4: return (
        <div className="space-y-4">
          {selectedProject ? (
            <div className="space-y-3">
              <div className="p-4 rounded-lg bg-muted/30 space-y-3">
                <div className="flex justify-between">
                  <span className="text-xs text-muted-foreground">Service Type</span>
                  <span className="text-xs font-medium">{String(selectedProject.service_type).replace(/_/g, " ")}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-xs text-muted-foreground">Quoted Price</span>
                  <span className="text-sm font-mono font-bold text-primary">{formatINR(Number(selectedProject.quoted_price))}</span>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">Pricing snapshot is auto-captured from the project&apos;s current values.</p>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Select a project first to see the pricing snapshot.</p>
          )}
        </div>
      )
      case 5: return (
        <div className="space-y-4">
          <TA label="Internal Notes" value={notes.internal_notes} onChange={v => setNotes(p => ({ ...p, internal_notes: v }))} rows={4} placeholder="Notes for the team (not shared with client)…" />
          <TA label="Special Instructions" value={notes.special_instructions} onChange={v => setNotes(p => ({ ...p, special_instructions: v }))} rows={3} placeholder="Any special requirements or constraints…" />
          <div>
            <label className="block text-xs font-medium mb-1.5 text-muted-foreground">Lead Status</label>
            <div className="flex gap-2">
              {LEAD_STATUS_OPTIONS.map(s => (
                <button key={s} onClick={() => setNotes(p => ({ ...p, lead_status: s }))}
                  className={cn("text-xs px-3 py-1.5 rounded-full border transition-all",
                    notes.lead_status === s
                      ? s === "HOT" ? "bg-orange-500 text-white border-orange-500"
                        : s === "WARM" ? "bg-yellow-500 text-white border-yellow-500"
                        : s === "COLD" ? "bg-blue-500 text-white border-blue-500"
                        : "bg-muted text-muted-foreground border-muted"
                      : "border-border/50 text-muted-foreground hover:border-primary/50")}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>
      )
      default: return null
    }
  }

  const progress = ((step + 1) / SECTIONS.length) * 100

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      {/* Progress */}
      <div className="space-y-2">
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>Step {step + 1} of {SECTIONS.length} — {SECTIONS[step]}</span>
          <span>{Math.round(progress)}%</span>
        </div>
        <div className="h-1.5 bg-muted rounded-full overflow-hidden">
          <div className="h-full bg-primary rounded-full transition-all duration-300" style={{ width: `${progress}%` }} />
        </div>
        {/* Step dots */}
        <div className="flex gap-2">
          {SECTIONS.map((s, i) => (
            <button key={s} onClick={() => setStep(i)}
              className={cn("flex-1 text-[10px] py-1 rounded text-center truncate transition-colors",
                i === step ? "bg-primary text-primary-foreground" : i < step ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground")}>
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Form card */}
      <Card className="border-border/40">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">{SECTIONS[step]}</CardTitle>
        </CardHeader>
        <CardContent>{renderSection()}</CardContent>
      </Card>

      {/* Navigation */}
      <div className="flex gap-2">
        <Button variant="outline" onClick={() => setStep(s => s - 1)} disabled={step === 0} className="gap-1">
          <ChevronLeft className="h-4 w-4" /> Back
        </Button>
        <div className="flex-1" />
        {step < SECTIONS.length - 1 ? (
          <Button onClick={() => setStep(s => s + 1)} disabled={step === 0 && (!projectId || !clientId)} className="gap-1">
            Next <ChevronRight className="h-4 w-4" />
          </Button>
        ) : (
          <div className="flex gap-2">
            <Button variant="outline" onClick={downloadPDF} disabled={saving || !projectId} className="gap-1">
              <Download className="h-4 w-4" /> PDF
            </Button>
            <Button onClick={saveBrief} disabled={saving || !projectId || !clientId} className="gap-1">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : saved ? <CheckCircle2 className="h-4 w-4 text-green-400" /> : <FileText className="h-4 w-4" />}
              {saved ? "Saved!" : "Save Brief"}
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
