"use client"

import { useState, useEffect, useRef } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { formatINR } from "@/lib/pricing"
import {
  Building2,
  FileText,
  Layers,
  ShieldCheck,
  Zap,
  Plus,
  ArrowRight,
  Sparkles,
  ChevronRight,
  TrendingUp,
  FolderOpen,
} from "lucide-react"
import { DealRecord, DealStage } from "@/lib/deals_store"
import { BdStepClientIntake } from "./BdStepClientIntake"
import { BdStepBriefMaker } from "./BdStepBriefMaker"
import { BdStepScopingWaterfall } from "./BdStepScopingWaterfall"
import { BdStepSowSopCms } from "./BdStepSowSopCms"
import { BdStepExecuteHandoff } from "./BdStepExecuteHandoff"

interface Props {
  initialDeals: DealRecord[]
  clients: Array<{ id: string; name: string; contact_person?: string; email?: string; phone?: string }>
}

const STEPS: Array<{ id: number; key: DealStage; label: string; icon: any }> = [
  { id: 1, key: "INTAKE", label: "1. Client Intake", icon: Building2 },
  { id: 2, key: "BRIEFING", label: "2. AI Discovery Brief", icon: FileText },
  { id: 3, key: "SCOPING", label: "3. Scope & Pricing", icon: Layers },
  { id: 4, key: "AGREEMENT_DRAFT", label: "4. SOW, SOP & Vault", icon: ShieldCheck },
  { id: 5, key: "SENT_FOR_SIGNATURE", label: "5. Sign & Spawn", icon: Zap },
]

export function BdWorkflowClient({ initialDeals, clients }: Props) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [deals, setDeals] = useState<DealRecord[]>(initialDeals)
  const [activeDealId, setActiveDealId] = useState<string>(initialDeals[0]?.id || "")
  const [currentStep, setCurrentStep] = useState<number>(1)
  const [isSaving, setIsSaving] = useState(false)
  const processedParamRef = useRef<string | null>(null)

  // Auto-link client from URL params (?clientId=...&clientName=...) safely without duplicate keys
  useEffect(() => {
    const qClientId = searchParams.get("clientId")
    const qClientName = searchParams.get("clientName")
    const paramKey = `${qClientId || ""}-${qClientName || ""}`

    if ((qClientId || qClientName) && processedParamRef.current !== paramKey) {
      processedParamRef.current = paramKey

      const existingClientDeal = deals.find(d => (qClientId && d.client_id === qClientId) || (qClientName && d.client_name === qClientName))
      if (existingClientDeal) {
        queueMicrotask(() => setActiveDealId(existingClientDeal.id))
        return
      }

      const foundClient = clients.find(c => c.id === qClientId)
      const autoDealTitle = `${qClientName || foundClient?.name || "Client"} — Digital & Brand Scope`

      // Persist to backend API & Supabase
      fetch("/api/deals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: autoDealTitle,
          clientId: qClientId || null,
          clientName: qClientName || foundClient?.name || "Client",
          contactPerson: foundClient?.contact_person || undefined,
          email: foundClient?.email || undefined,
          phone: foundClient?.phone || undefined,
          serviceType: "WEBSITE_DESIGN",
          targetValue: 485000,
          leadStatus: "HOT",
          icpScore: 95,
        }),
      })
        .then(res => res.json())
        .then(createdDeal => {
          if (createdDeal && createdDeal.id) {
            setDeals(prev => [createdDeal, ...prev.filter(d => d.id !== createdDeal.id)])
            setActiveDealId(createdDeal.id)
            setCurrentStep(1)
          }
        })
        .catch(err => {
          console.warn("Auto deal creation notice:", err)
        })
    }
  }, [searchParams, clients, deals])

  const activeDeal = deals.find(d => d.id === activeDealId) || deals[0]

  const handleCreateNewDeal = async () => {
    const newDealPayload = {
      title: "New Creative Project Deal",
      serviceType: "WEBSITE_DESIGN",
      targetValue: 350000,
      leadStatus: "HOT",
      icpScore: 90,
    }

    try {
      const res = await fetch("/api/deals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newDealPayload),
      })
      const created = await res.json()
      if (created && created.id) {
        setDeals(prev => [created, ...prev.filter(d => d.id !== created.id)])
        setActiveDealId(created.id)
        setCurrentStep(1)
      }
    } catch (err) {
      console.error("Failed to create new deal:", err)
    }
  }

  const handleUpdateDeal = async (updates: Partial<DealRecord>) => {
    if (!activeDeal) return
    setIsSaving(true)

    const updatedDeal = { ...activeDeal, ...updates, updated_at: new Date().toISOString() }
    setDeals(deals.map(d => (d.id === activeDeal.id ? updatedDeal : d)))

    try {
      const res = await fetch(`/api/deals/${activeDeal.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      })
      const saved = await res.json()
      if (saved && saved.id) {
        setDeals(prev => prev.map(d => d.id === saved.id ? { ...d, ...saved } : d))
      }
    } catch (err) {
      console.error("Failed to save deal patch:", err)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Banner & Deal Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-primary" /> BD &amp; Deal Flow Engine
          </h1>
          <p className="text-muted-foreground text-xs mt-1">
            Sequential Quote-to-Execution Pipeline: Client Intake ➔ AI Brief ➔ Scoping Waterfall ➔ SOW/SOP CMS ➔ 1-Click Project Spawn
          </p>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 hide-scrollbar">
          <Button
            size="sm"
            onClick={handleCreateNewDeal}
            className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold flex items-center gap-1.5 shrink-0 shadow-sm"
          >
            <Plus className="h-4 w-4" /> New Deal
          </Button>

          {/* Deals Dropdown Switcher */}
          <select
            value={activeDealId}
            onChange={e => {
              setActiveDealId(e.target.value)
              setCurrentStep(1)
            }}
            className="h-9 rounded-xl border border-slate-700 bg-slate-900 px-3 text-xs font-semibold text-foreground shadow-sm focus:ring-1 focus:ring-primary truncate max-w-[260px]"
          >
            {deals.map(d => (
              <option key={d.id} value={d.id}>
                {d.title} ({formatINR(d.target_value)})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Sequential Stepper Navigation Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 p-2 bg-slate-900/90 border border-slate-800 rounded-2xl shadow-lg">
        {STEPS.map(step => {
          const Icon = step.icon
          const isActive = currentStep === step.id
          const isCompleted = currentStep > step.id

          return (
            <button
              key={step.id}
              type="button"
              onClick={() => setCurrentStep(step.id)}
              className={`flex items-center gap-2 p-2.5 rounded-xl text-xs font-semibold transition-all ${
                isActive
                  ? "bg-primary text-primary-foreground shadow-md"
                  : isCompleted
                  ? "bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20"
                  : "bg-slate-950/40 text-muted-foreground hover:bg-slate-800 hover:text-foreground"
              }`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${isActive ? "text-primary-foreground" : isCompleted ? "text-emerald-400" : "text-muted-foreground"}`} />
              <span className="truncate">{step.label}</span>
            </button>
          )
        })}
      </div>

      {/* Active Step Canvas */}
      {activeDeal ? (
        <div className="animate-fade-in">
          {currentStep === 1 && (
            <BdStepClientIntake
              deal={activeDeal}
              clients={clients}
              onUpdate={handleUpdateDeal}
              onNext={() => setCurrentStep(2)}
            />
          )}

          {currentStep === 2 && (
            <BdStepBriefMaker
              deal={activeDeal}
              onUpdate={handleUpdateDeal}
              onNext={() => setCurrentStep(3)}
              onBack={() => setCurrentStep(1)}
            />
          )}

          {currentStep === 3 && (
            <BdStepScopingWaterfall
              deal={activeDeal}
              onUpdate={handleUpdateDeal}
              onNext={() => setCurrentStep(4)}
              onBack={() => setCurrentStep(2)}
            />
          )}

          {currentStep === 4 && (
            <BdStepSowSopCms
              deal={activeDeal}
              onUpdate={handleUpdateDeal}
              onNext={() => setCurrentStep(5)}
              onBack={() => setCurrentStep(3)}
            />
          )}

          {currentStep === 5 && (
            <BdStepExecuteHandoff
              deal={activeDeal}
              onUpdate={handleUpdateDeal}
              onBack={() => setCurrentStep(4)}
            />
          )}
        </div>
      ) : (
        <div className="p-12 text-center text-muted-foreground">
          No deals available. Click &quot;New Deal&quot; above to start a new opportunity.
        </div>
      )}
    </div>
  )
}
