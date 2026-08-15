"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { CheckSquare, Square, Plus, Loader2, ChevronDown, ChevronRight, Trash2 } from "lucide-react"
import { cn } from "@/lib/utils"

// ── The 5 Karma Delivery phases with default items ────────────
const KARMA_PHASES = [
  {
    name: "Mindful Discovery",
    color: "hsl(217 91% 60%)",
    defaults: ["Brief received & reviewed", "Research complete", "Moodboard approved by client"],
  },
  {
    name: "Strategy",
    color: "hsl(280 65% 60%)",
    defaults: ["Brand architecture defined", "Positioning statement finalised", "Messaging hierarchy set"],
  },
  {
    name: "Concept",
    color: "hsl(38 92% 50%)",
    defaults: ["Initial concepts presented", "Direction selected by client", "Concept refinement done"],
  },
  {
    name: "Design",
    color: "hsl(24 100% 55%)",
    defaults: ["Files in production", "Revision 1 completed", "Revision 2 completed", "Final files ready"],
  },
  {
    name: "Karma Delivery",
    color: "hsl(142 71% 45%)",
    defaults: ["Pre-press / handoff complete", "Client sign-off received", "Final files delivered"],
  },
]

interface ChecklistItem {
  id: string; phase_name: string; checklist_item: string; is_done: boolean; sort_order: number
}
interface Task { id: string; name: string; status: string }

interface Props {
  projectId: string
  initialChecklist: ChecklistItem[]
  tasks: Task[]
  role: string
}

export function KarmaChecklistClient({ projectId, initialChecklist, tasks, role }: Props) {
  const [checklist, setChecklist] = useState<ChecklistItem[]>(initialChecklist)
  const [expanded, setExpanded]   = useState<Set<string>>(new Set(KARMA_PHASES.map(p => p.name)))
  const [adding, setAdding]       = useState<string | null>(null)
  const [newItem, setNewItem]     = useState("")
  const [saving, setSaving]       = useState(false)
  const canEdit = ["DIRECTOR", "PM"].includes(role)

  const phaseItems = (phase: string) => checklist.filter(c => c.phase_name === phase)

  const phasePct = (phase: string) => {
    const items = phaseItems(phase)
    if (!items.length) return 0
    return Math.round((items.filter(i => i.is_done).length / items.length) * 100)
  }

  const overallPct = () => {
    if (!checklist.length) return 0
    return Math.round((checklist.filter(c => c.is_done).length / checklist.length) * 100)
  }

  const toggleItem = async (id: string, isDone: boolean) => {
    setChecklist(prev => prev.map(c => c.id === id ? { ...c, is_done: !isDone } : c))
    await fetch(`/api/checklist/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_done: !isDone }),
    })
  }

  const deleteItem = async (id: string) => {
    setChecklist(prev => prev.filter(c => c.id !== id))
    await fetch(`/api/checklist/${id}`, { method: "DELETE" })
  }

  const addItem = async (phaseName: string) => {
    if (!newItem.trim()) return
    setSaving(true)
    const res = await fetch("/api/checklist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        projectId,
        phaseName,
        checklistItem: newItem.trim(),
        sortOrder: phaseItems(phaseName).length,
      }),
    })
    const data = await res.json()
    if (data.id) {
      setChecklist(prev => [...prev, { ...data, phase_name: phaseName, checklist_item: newItem.trim(), is_done: false }])
    }
    setNewItem(""); setAdding(null); setSaving(false)
  }

  const seedDefaults = async (phase: typeof KARMA_PHASES[0]) => {
    if (phaseItems(phase.name).length > 0) return
    setSaving(true)
    for (let i = 0; i < phase.defaults.length; i++) {
      const res = await fetch("/api/checklist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId, phaseName: phase.name, checklistItem: phase.defaults[i], sortOrder: i }),
      })
      const data = await res.json()
      if (data.id) {
        setChecklist(prev => [...prev, { id: data.id, phase_name: phase.name, checklist_item: phase.defaults[i], is_done: false, sort_order: i }])
      }
    }
    setSaving(false)
  }

  return (
    <div className="space-y-4">
      {/* Overall progress */}
      <Card className="glass border-border/40">
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium">Overall Delivery Progress</p>
            <p className="text-xl font-mono font-bold text-primary">{overallPct()}%</p>
          </div>
          <div className="h-2.5 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${overallPct()}%`,
                background: "linear-gradient(90deg, hsl(217 91% 60%), hsl(142 71% 45%))",
              }}
            />
          </div>
          <div className="mt-2 flex gap-4">
            {KARMA_PHASES.map(phase => (
              <div key={phase.name} className="flex items-center gap-1.5">
                <div className="h-2 w-2 rounded-full" style={{ backgroundColor: phase.color }} />
                <span className="text-[10px] text-muted-foreground">{phasePct(phase.name)}%</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Phases */}
      {KARMA_PHASES.map(phase => {
        const items = phaseItems(phase.name)
        const pct = phasePct(phase.name)
        const isExpanded = expanded.has(phase.name)
        const done = items.filter(i => i.is_done).length

        return (
          <Card key={phase.name} className="border-border/40">
            <CardHeader className="py-3 px-4 cursor-pointer select-none"
              onClick={() => setExpanded(prev => {
                const s = new Set(prev); s.has(phase.name) ? s.delete(phase.name) : s.add(phase.name); return s
              })}>
              <div className="flex items-center gap-3">
                {isExpanded ? <ChevronDown className="h-4 w-4 text-muted-foreground" /> : <ChevronRight className="h-4 w-4 text-muted-foreground" />}
                <div className="h-3 w-3 rounded-full" style={{ backgroundColor: phase.color }} />
                <CardTitle className="text-sm font-semibold flex-1">{phase.name}</CardTitle>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-muted-foreground">{done}/{items.length}</span>
                  <div className="w-16 h-1.5 bg-muted rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: phase.color }} />
                  </div>
                  <span className="text-xs font-mono font-semibold w-8 text-right"
                    style={{ color: pct === 100 ? "hsl(142 71% 45%)" : "inherit" }}>
                    {pct}%
                  </span>
                </div>
              </div>
            </CardHeader>

            {isExpanded && (
              <CardContent className="pt-0 px-4 pb-3">
                {/* Seed defaults button */}
                {items.length === 0 && canEdit && (
                  <div className="text-center py-3">
                    <Button size="sm" variant="outline" className="text-xs" onClick={() => seedDefaults(phase)} disabled={saving}>
                      {saving ? <Loader2 className="h-3 w-3 animate-spin" /> : "Seed default checklist items"}
                    </Button>
                  </div>
                )}

                {/* Items */}
                {items.map(item => (
                  <div key={item.id} className="flex items-center gap-2 py-1.5 group">
                    <button onClick={() => toggleItem(item.id, item.is_done)} className="shrink-0">
                      {item.is_done
                        ? <CheckSquare className="h-4 w-4" style={{ color: phase.color }} />
                        : <Square className="h-4 w-4 text-muted-foreground" />}
                    </button>
                    <span className={cn("text-sm flex-1", item.is_done && "line-through text-muted-foreground")}>
                      {item.checklist_item}
                    </span>
                    {canEdit && (
                      <button
                        onClick={() => deleteItem(item.id)}
                        className="opacity-0 group-hover:opacity-100 transition-opacity text-red-400 hover:text-red-300"
                        title="Delete item"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))}

                {/* Add item */}
                {canEdit && adding === phase.name ? (
                  <div className="flex gap-2 mt-2">
                    <Input autoFocus value={newItem} onChange={e => setNewItem(e.target.value)}
                      placeholder="Add checklist item…" className="h-7 text-xs"
                      onKeyDown={e => { if (e.key === "Enter") addItem(phase.name); if (e.key === "Escape") setAdding(null) }} />
                    <Button size="sm" className="h-7 text-xs" onClick={() => addItem(phase.name)} disabled={saving}>Add</Button>
                    <Button size="sm" variant="ghost" className="h-7" onClick={() => setAdding(null)}>✕</Button>
                  </div>
                ) : canEdit ? (
                  <Button size="sm" variant="ghost" className="h-7 text-xs mt-1 text-muted-foreground"
                    onClick={() => { setAdding(phase.name); setNewItem("") }}>
                    <Plus className="h-3 w-3" /> Add item
                  </Button>
                ) : null}
              </CardContent>
            )}
          </Card>
        )
      })}
    </div>
  )
}
