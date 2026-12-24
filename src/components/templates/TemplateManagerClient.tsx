"use client"

import { useState, useMemo } from "react"
import { toast } from "sonner"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { formatINR } from "@/lib/pricing"
import { MASTER_TEMPLATES, MasterProjectTemplate } from "@/lib/templates"
import {
  Copy,
  TrendingUp,
  Package,
  Users,
  IndianRupee,
  Loader2,
  ExternalLink,
  Sparkles,
  ListTodo,
  CheckCircle2,
} from "lucide-react"
import { cn } from "@/lib/utils"
import Link from "next/link"
import { useRouter } from "next/navigation"

interface Project {
  id: string
  name: string
  service_type: string
  quoted_price: number
  status: string
  client_id: string | null
  clients: { name: string } | null
}

interface Client {
  id: string
  name: string
}

interface Props {
  projects: Project[]
  clients:  Client[]
  role:     string
}

export function TemplateManagerClient({ projects, clients, role }: Props) {
  const router = useRouter()
  // ── Scale Model State ──────────────────────────────────────────
  const [numTemplates,   setNumTemplates]   = useState(1)
  const [numClients,     setNumClients]     = useState(10)
  const [packagePrice,   setPackagePrice]   = useState(125000)
  const [buildCostPct,   setBuildCostPct]   = useState(30)  // % of quoted_price that is template build cost
  const [selectedMaster, setSelectedMaster] = useState<Project | null>(null)
  const [selectedBlueprint, setSelectedBlueprint] = useState<MasterProjectTemplate>(MASTER_TEMPLATES[0])

  // ── Spawn Client Modal ─────────────────────────────────────────
  const [showSpawn,    setShowSpawn]    = useState(false)
  const [spawnName,    setSpawnName]    = useState("")
  const [spawnClient,  setSpawnClient]  = useState("")
  const [spawning,     setSpawning]     = useState(false)
  const [spawnResult,  setSpawnResult]  = useState<string | null>(null)

  // ── Scale Model Calculations ───────────────────────────────────
  const model = useMemo(() => {
    const baseQuoted         = selectedMaster ? Number(selectedMaster.quoted_price) : packagePrice
    const templateBuildCost  = (baseQuoted * buildCostPct) / 100
    const perClientCost      = baseQuoted - templateBuildCost
    const totalTemplateCost  = templateBuildCost * numTemplates
    const totalDeliveryCost  = perClientCost * numClients
    const totalStudioCost    = totalTemplateCost + totalDeliveryCost
    const totalRevenue        = packagePrice * numClients
    const grossProfit         = totalRevenue - totalStudioCost
    const profitMargin        = totalRevenue > 0 ? (grossProfit / totalRevenue) * 100 : 0

    return {
      templateBuildCost, perClientCost, totalTemplateCost,
      totalDeliveryCost, totalStudioCost, totalRevenue,
      grossProfit, profitMargin,
    }
  }, [numTemplates, numClients, packagePrice, buildCostPct, selectedMaster])

  const spawnFromBlueprint = async (tpl: MasterProjectTemplate) => {
    if (!spawnName.trim()) {
      toast.error("Please enter a Project Name to spawn")
      return
    }
    setSpawning(true)
    setSpawnResult(null)

    try {
      // 1. Create project
      const pRes = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: spawnName.trim(),
          serviceType: tpl.serviceType,
          clientId: spawnClient || null,
          quotedPrice: packagePrice,
          spawnedFromTemplateId: tpl.id,
        }),
      })

      if (!pRes.ok) throw new Error("Failed to create project")
      const { id: newProjectId } = await pRes.json()

      // 2. Sync all stages, tasks, subtasks from template blueprint
      await fetch("/api/contracts/sync-tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: newProjectId,
          stages: tpl.stages,
        }),
      })

      setSpawnResult(`✅ Successfully spawned project with ${tpl.stages.length} stages & complete BD/PM task tree!`)
      setTimeout(() => {
        router.push(`/dashboard/projects/${newProjectId}/tasks`)
      }, 1200)
    } catch (err: any) {
      setSpawnResult(`❌ Error: ${err.message}`)
    } finally {
      setSpawning(false)
    }
  }

  return (
    <div className="space-y-8">
      {/* ── 0. MASTER DISCIPLINE BLUEPRINTS (BD + PM + TASKS + SUBTASKS) ── */}
      <Card className="glass border-primary/40 bg-gradient-to-br from-primary/5 via-card/90 to-background shadow-xl">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary animate-pulse" />
                Master Discipline Blueprints with BD &amp; PM Pre-Tasks
              </CardTitle>
              <CardDescription className="text-xs mt-0.5">
                Pre-configured studio operating models containing discovery pre-tasks, PM governance, and complete task/subtask hierarchies
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {MASTER_TEMPLATES.map(tpl => {
              const isSelected = selectedBlueprint.id === tpl.id
              const totalTasks = tpl.stages.reduce((sum, s) => sum + s.tasks.length, 0)
              const totalHours = tpl.stages.reduce((sum, s) => sum + s.hrsPerPerson * s.numPeople, 0)

              return (
                <div
                  key={tpl.id}
                  onClick={() => setSelectedBlueprint(tpl)}
                  className={cn(
                    "p-4 rounded-xl border cursor-pointer transition-all duration-200 space-y-3",
                    isSelected
                      ? "border-primary bg-primary/10 shadow-md ring-1 ring-primary"
                      : "border-border/40 bg-card/60 hover:border-primary/40"
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-bold text-foreground leading-snug">{tpl.name}</span>
                    <Badge variant="secondary" className="text-[9px] shrink-0">
                      {tpl.serviceType.replace(/_/g, " ")}
                    </Badge>
                  </div>

                  <p className="text-[11px] text-muted-foreground line-clamp-2">{tpl.description}</p>

                  <div className="flex items-center justify-between pt-2 border-t border-border/30 text-[11px] font-mono text-muted-foreground">
                    <span>{tpl.stages.length} Stages ({totalTasks} Tasks)</span>
                    <span className="font-bold text-primary">{totalHours}h</span>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Quick Spawn Box for Selected Blueprint */}
          <div className="p-4 rounded-xl bg-background/80 border border-border/50 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <ListTodo className="h-4 w-4 text-primary" />
                Spawn New Project from: {selectedBlueprint.name}
              </span>
              <span className="text-[11px] text-amber-400 font-semibold">
                Includes BD Scoping &amp; PM Pre-tasks
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Input
                placeholder="New Project Name (e.g. ZenFlow SaaS Portal)"
                value={spawnName}
                onChange={e => setSpawnName(e.target.value)}
                className="h-9 text-xs"
              />

              <select
                value={spawnClient}
                onChange={e => setSpawnClient(e.target.value)}
                className="h-9 rounded-md border border-input bg-background px-3 py-1 text-xs shadow-sm"
              >
                <option value="">Select Client (Optional)</option>
                {clients.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>

              <Button
                onClick={() => spawnFromBlueprint(selectedBlueprint)}
                disabled={spawning || !spawnName.trim()}
                className="h-9 text-xs font-semibold bg-primary hover:bg-primary/90 text-primary-foreground flex items-center justify-center gap-1.5 shadow-sm"
              >
                {spawning ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Copy className="h-3.5 w-3.5" />}
                {spawning ? "Spawning Tasks..." : "Spawn Project & Sync Tasks"}
              </Button>
            </div>

            {spawnResult && (
              <p className="text-xs font-semibold pt-1 text-foreground animate-in fade-in">
                {spawnResult}
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* ── 1. Select Template Master Project ── */}
      <Card className="glass border-border/40">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Package className="h-4 w-4 text-primary" /> Live Projects as Template Masters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-xs text-muted-foreground mb-4">
            Select any active or delivered project to use its pricing waterfall as the benchmark for scale modeling.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {projects.map(p => (
              <button
                key={p.id}
                onClick={() => { setSelectedMaster(p === selectedMaster ? null : p); setPackagePrice(Number(p.quoted_price)) }}
                className={cn(
                  "text-left p-3 rounded-lg border transition-all hover:border-primary/60",
                  selectedMaster?.id === p.id
                    ? "border-primary bg-primary/10 ring-1 ring-primary"
                    : "border-border/40 bg-background/50"
                )}
              >
                <div className="flex items-start justify-between gap-2 mb-1">
                  <p className="text-sm font-semibold leading-tight">{p.name}</p>
                  {selectedMaster?.id === p.id && (
                    <Badge className="text-[9px] bg-primary/20 text-primary border-0 shrink-0">MASTER</Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">{String(p.service_type).replace(/_/g, " ")}</p>
                <p className="text-xs font-mono text-primary mt-1">{formatINR(Number(p.quoted_price))}</p>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* ── 2. Live Scale Cost Model ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Inputs */}
        <Card className="glass border-border/40">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" /> Scale Parameters
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Number of Master Templates</label>
              <Input
                type="number" min={1} max={50} value={numTemplates}
                onChange={e => setNumTemplates(Math.max(1, parseInt(e.target.value) || 1))}
                className="font-mono text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">
                Number of Client Projects (N = {numClients})
              </label>
              <input
                type="range" min={1} max={100} value={numClients}
                onChange={e => setNumClients(parseInt(e.target.value))}
                className="w-full accent-primary"
              />
              <div className="flex justify-between text-xs text-muted-foreground mt-1">
                <span>1</span><span className="text-primary font-bold">{numClients}</span><span>100</span>
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Package Price per Client (₹)</label>
              <Input
                type="number" min={0} step={5000} value={packagePrice}
                onChange={e => setPackagePrice(Math.max(0, parseInt(e.target.value) || 0))}
                className="font-mono text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">
                Template Build Cost as % of quoted price ({buildCostPct}%)
              </label>
              <input
                type="range" min={5} max={60} value={buildCostPct}
                onChange={e => setBuildCostPct(parseInt(e.target.value))}
                className="w-full accent-primary"
              />
              <div className="flex justify-between text-xs text-muted-foreground mt-1">
                <span>5%</span><span className="text-primary font-bold">{buildCostPct}%</span><span>60%</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Outputs */}
        <Card className="glass border-border/40">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <IndianRupee className="h-4 w-4 text-primary" /> Scale Cost Model
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between text-xs py-1 border-b border-border/20">
              <span className="text-muted-foreground">Template Build Cost:</span>
              <span className="font-mono font-bold text-foreground">{formatINR(model.templateBuildCost)}</span>
            </div>
            <div className="flex justify-between text-xs py-1 border-b border-border/20">
              <span className="text-muted-foreground">Per-Client Delivery Cost:</span>
              <span className="font-mono font-bold text-foreground">{formatINR(model.perClientCost)}</span>
            </div>
            <div className="flex justify-between text-xs py-1 border-b border-border/20">
              <span className="text-muted-foreground">Total Studio Cost:</span>
              <span className="font-mono font-bold text-foreground">{formatINR(model.totalStudioCost)}</span>
            </div>
            <div className="flex justify-between text-xs py-1 border-b border-border/20">
              <span className="text-muted-foreground">Total Scaled Revenue:</span>
              <span className="font-mono font-bold text-primary">{formatINR(model.totalRevenue)}</span>
            </div>
            <div className="flex justify-between text-sm py-2 bg-primary/10 px-3 rounded-lg border border-primary/30">
              <span className="font-bold text-foreground">Gross Profit Margin:</span>
              <span className="font-mono font-extrabold text-emerald-400">
                {formatINR(model.grossProfit)} ({model.profitMargin.toFixed(1)}%)
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
