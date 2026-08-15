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
  FileSignature,
  Plus,
  Trash2,
  Sparkles,
  Layers,
  CheckCircle2,
  ArrowRight,
  ListTodo,
  ShieldCheck,
  Zap,
  Loader2,
} from "lucide-react"
import { cn } from "@/lib/utils"

interface SowScopeBuilderProps {
  projectId: string
  projectName: string
  clientId: string | null
  currentQuotedPrice: number
  onSyncComplete?: () => void
  onContractGenerated?: (contract: any) => void
}

export function SowScopeBuilder({
  projectId,
  projectName,
  clientId,
  currentQuotedPrice,
  onSyncComplete,
  onContractGenerated,
}: SowScopeBuilderProps) {
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>("tpl-web-master")
  const [stages, setStages] = useState<TemplateStage[]>(MASTER_TEMPLATES[0].stages)
  const [marginPct, setMarginPct] = useState(25)
  const [commissionPct, setCommissionPct] = useState(5)
  const [bufferPct, setBufferPct] = useState(10)
  const [isSyncing, setIsSyncing] = useState(false)
  const [isGeneratingSow, setIsGeneratingSow] = useState(false)
  const [syncSuccess, setSyncSuccess] = useState(false)
  const [currency, setCurrency] = useState("INR")

  // Load selected template
  const handleLoadTemplate = (tplId: string) => {
    setSelectedTemplateId(tplId)
    const tpl = MASTER_TEMPLATES.find(t => t.id === tplId)
    if (tpl) {
      setStages(JSON.parse(JSON.stringify(tpl.stages))) // deep copy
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

  // Add a new stage
  const addStage = () => {
    setStages([
      ...stages,
      {
        stageName: "New Stage / Deliverable",
        roleName: "Designer",
        hrsPerPerson: 20,
        numPeople: 1,
        hourlyRate: 1500,
        tasks: [
          {
            name: "Initial Deliverable Task",
            estimatedHours: 10,
            priority: "P1",
            subtasks: ["Subtask item 1", "Subtask item 2"],
          },
        ],
      },
    ])
  }

  // Remove stage
  const removeStage = (idx: number) => {
    setStages(stages.filter((_, i) => i !== idx))
  }

  // Add task to a stage
  const addTask = (stageIdx: number) => {
    const updated = [...stages]
    updated[stageIdx].tasks.push({
      name: "New Task Item",
      estimatedHours: 8,
      priority: "P2",
      subtasks: ["Action step 1"],
    })
    setStages(updated)
  }

  // Add subtask to a task
  const addSubtask = (stageIdx: number, taskIdx: number) => {
    const updated = [...stages]
    updated[stageIdx].tasks[taskIdx].subtasks.push("New subtask step")
    setStages(updated)
  }

  // 1-Click Sync Scope to Project Database
  const handleSyncToProject = async () => {
    setIsSyncing(true)
    setSyncSuccess(false)
    try {
      const res = await fetch("/api/contracts/sync-tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          stages,
        }),
      })

      if (res.ok) {
        setSyncSuccess(true)
        if (onSyncComplete) onSyncComplete()
      }
    } catch (err) {
      console.error("Sync error:", err)
    } finally {
      setIsSyncing(false)
    }
  }

  // Generate SOW Contract with Digital Signatures
  const handleGenerateSow = async () => {
    setIsGeneratingSow(true)
    try {
      // First sync the tasks
      await handleSyncToProject()

      // Generate scope markdown from stages and tasks
      let scopeMd = `### Statement of Work Deliverables & Task Hierarchy\n\n`
      stages.forEach((s, i) => {
        scopeMd += `**Stage ${i + 1}: ${s.stageName}** (${s.hrsPerPerson * s.numPeople} Total Hours)\n`
        s.tasks.forEach(t => {
          scopeMd += `- [ ] **${t.name}** (${t.estimatedHours}h)\n`
          t.subtasks.forEach(st => {
            scopeMd += `  - ${st}\n`
          })
        })
        scopeMd += `\n`
      })

      const res = await fetch("/api/contracts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          clientId,
          contractType: "SOW",
          title: `${projectName} — Statement of Work`,
          totalValue: waterfall.quotedPrice,
          currency,
          scopeMarkdown: scopeMd,
        }),
      })

      if (res.ok) {
        const createdContract = await res.json()
        if (onContractGenerated) onContractGenerated(createdContract)
      }
    } catch (err) {
      console.error("Failed to generate SOW", err)
    } finally {
      setIsGeneratingSow(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Template Selector Bar */}
      <Card className="glass border-border/50">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              SOW Agreement & Pre-Project Scoping Builder
            </span>
            <div className="flex items-center gap-2 text-xs font-normal">
              <span>Select Discipline Template:</span>
              <select
                value={selectedTemplateId}
                onChange={e => handleLoadTemplate(e.target.value)}
                className="h-8 rounded-md border border-input bg-background px-2.5 py-1 text-xs shadow-sm font-semibold"
              >
                {MASTER_TEMPLATES.map(t => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          </CardTitle>
          <CardDescription>
            Assemble deliverables, business development & project management pre-tasks. Items clarified here automatically sync into your project tasks tree and pricing waterfall.
          </CardDescription>
        </CardHeader>
      </Card>

      {/* Live Waterfall Banner */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="p-3 rounded-xl bg-card border border-border/40">
          <span className="text-[11px] text-muted-foreground block">Direct Labor</span>
          <span className="text-base font-bold font-mono text-foreground">
            {formatINR(waterfall.directLabourCost)}
          </span>
        </div>
        <div className="p-3 rounded-xl bg-card border border-border/40">
          <span className="text-[11px] text-muted-foreground block">Base (+25% Margin)</span>
          <span className="text-base font-bold font-mono text-[hsl(217_91%_60%)]">
            {formatINR(waterfall.projectBaseCost)}
          </span>
        </div>
        <div className="p-3 rounded-xl bg-card border border-border/40">
          <span className="text-[11px] text-muted-foreground block">Floor Price</span>
          <span className="text-base font-bold font-mono text-amber-400">
            {formatINR(waterfall.floorPrice)}
          </span>
        </div>
        <div className="p-3 rounded-xl bg-card border border-border/40 sm:col-span-2 bg-gradient-to-r from-primary/10 to-primary/5 border-primary/30">
          <span className="text-[11px] text-primary font-semibold block">Agreed SOW Quoted Value</span>
          <span className="text-xl font-extrabold font-mono text-primary">
            {currency === "INR" ? formatINR(waterfall.quotedPrice) : `${currency} ${waterfall.quotedPrice.toLocaleString()}`}
          </span>
        </div>
      </div>

      {/* Stages & Tasks Editor */}
      <div className="space-y-4">
        {stages.map((stage, sIdx) => {
          const isPre = stage.isPreTask

          return (
            <Card
              key={sIdx}
              className={cn(
                "border transition-all duration-200",
                isPre ? "border-amber-500/40 bg-amber-500/5" : "border-border/60 bg-card/60"
              )}
            >
              <CardHeader className="py-3 px-4 flex flex-row items-center justify-between border-b border-border/30">
                <div className="flex items-center gap-2 flex-1 mr-4">
                  {isPre && (
                    <Badge variant="warning" className="text-[10px] uppercase font-bold shrink-0">
                      BD / PM Pre-Task
                    </Badge>
                  )}
                  <Input
                    value={stage.stageName}
                    onChange={e => {
                      const upd = [...stages]
                      upd[sIdx].stageName = e.target.value
                      setStages(upd)
                    }}
                    className="h-8 text-xs font-bold bg-transparent border-transparent hover:border-input focus:border-input px-1 flex-1"
                  />
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5 text-xs">
                    <span className="text-muted-foreground">Hours:</span>
                    <Input
                      type="number"
                      value={stage.hrsPerPerson}
                      onChange={e => {
                        const upd = [...stages]
                        upd[sIdx].hrsPerPerson = parseFloat(e.target.value) || 0
                        setStages(upd)
                      }}
                      className="w-16 h-7 text-xs font-mono text-right"
                    />
                  </div>

                  <div className="flex items-center gap-1.5 text-xs">
                    <span className="text-muted-foreground">Rate:</span>
                    <Input
                      type="number"
                      value={stage.hourlyRate}
                      onChange={e => {
                        const upd = [...stages]
                        upd[sIdx].hourlyRate = parseFloat(e.target.value) || 0
                        setStages(upd)
                      }}
                      className="w-20 h-7 text-xs font-mono text-right"
                    />
                  </div>

                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => removeStage(sIdx)}
                    className="h-7 w-7 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="p-4 space-y-3">
                {/* Tasks List */}
                <div className="space-y-2">
                  {stage.tasks.map((task, tIdx) => (
                    <div
                      key={tIdx}
                      className="p-2.5 rounded-lg bg-background/80 border border-border/40 space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-1">
                          <ListTodo className="h-3.5 w-3.5 text-primary shrink-0" />
                          <Input
                            value={task.name}
                            onChange={e => {
                              const upd = [...stages]
                              upd[sIdx].tasks[tIdx].name = e.target.value
                              setStages(upd)
                            }}
                            className="h-7 text-xs font-medium bg-transparent flex-1"
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-mono text-muted-foreground">
                            {task.estimatedHours}h
                          </span>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => addSubtask(sIdx, tIdx)}
                            className="h-6 px-2 text-[10px] text-primary"
                          >
                            + Subtask
                          </Button>
                        </div>
                      </div>

                      {/* Subtasks */}
                      {task.subtasks?.length > 0 && (
                        <div className="pl-6 space-y-1">
                          {task.subtasks.map((st, stIdx) => (
                            <div key={stIdx} className="flex items-center gap-2">
                              <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/60" />
                              <Input
                                value={st}
                                onChange={e => {
                                  const upd = [...stages]
                                  upd[sIdx].tasks[tIdx].subtasks[stIdx] = e.target.value
                                  setStages(upd)
                                }}
                                className="h-6 text-[11px] bg-transparent text-muted-foreground"
                              />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => addTask(sIdx)}
                  className="w-full h-7 text-xs text-muted-foreground border-dashed"
                >
                  <Plus className="h-3 w-3 mr-1" /> Add Task to {stage.stageName}
                </Button>
              </CardContent>
            </Card>
          )
        })}

        <Button
          variant="outline"
          onClick={addStage}
          className="w-full h-9 text-xs border-dashed text-primary font-semibold"
        >
          <Plus className="h-4 w-4 mr-1" /> Add New Stage / Scope Deliverable
        </Button>
      </div>

      {/* Action Footer */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 bg-card/80 rounded-2xl border border-primary/30 shadow-lg">
        <div>
          <span className="text-xs font-bold text-foreground block">
            Synchronize SOW Scope with Project Engine
          </span>
          <span className="text-[11px] text-muted-foreground">
            Saves deliverables as project stages, tasks, subtasks, and recalculates live quoted price
          </span>
        </div>

        <div className="flex items-center gap-2 self-stretch sm:self-auto">
          <Button
            variant="outline"
            onClick={handleSyncToProject}
            disabled={isSyncing}
            className="flex-1 sm:flex-initial h-9 text-xs"
          >
            {isSyncing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" />
            ) : syncSuccess ? (
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 mr-1" />
            ) : (
              <Layers className="h-3.5 w-3.5 mr-1" />
            )}
            {syncSuccess ? "Scope Synced to Tasks!" : "Sync Scope to Tasks"}
          </Button>

          <Button
            onClick={handleGenerateSow}
            disabled={isGeneratingSow}
            className="flex-1 sm:flex-initial h-9 text-xs bg-primary hover:bg-primary/90 text-primary-foreground font-semibold flex items-center gap-1.5"
          >
            {isGeneratingSow ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileSignature className="h-3.5 w-3.5" />}
            Generate SOW & E-Sign Link
          </Button>
        </div>
      </div>
    </div>
  )
}
