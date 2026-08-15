"use client"

import { useState } from "react"
import { TemplateManagerClient } from "./TemplateManagerClient"
import { StudioVaultClient } from "@/components/vault/StudioVaultClient"
import { Layers, Landmark, Sparkles } from "lucide-react"

interface Props {
  projects: any[]
  clients: any[]
  role: string
}

export function TemplatesPageWrapper({ projects, clients, role }: Props) {
  const [activeTab, setActiveTab] = useState<"blueprints" | "vault">("blueprints")

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Banner & View Mode Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Layers className="h-6 w-6 text-primary" /> Template &amp; Knowledge Vault
          </h1>
          <p className="text-muted-foreground text-xs mt-1">
            Master multi-client project blueprints, design token specs, legal SOW clauses, and studio operating handbooks.
          </p>
        </div>

        {/* Dual Tab Switcher */}
        <div className="flex items-center gap-1 bg-slate-900/90 p-1 rounded-2xl border border-slate-800 shadow-md">
          <button
            type="button"
            onClick={() => setActiveTab("blueprints")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeTab === "blueprints"
                ? "bg-primary text-primary-foreground shadow-sm font-bold"
                : "text-muted-foreground hover:text-foreground hover:bg-slate-800/50"
            }`}
          >
            <Layers className="h-4 w-4" /> Master Blueprints (3)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("vault")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeTab === "vault"
                ? "bg-primary text-primary-foreground shadow-sm font-bold"
                : "text-muted-foreground hover:text-foreground hover:bg-slate-800/50"
            }`}
          >
            <Landmark className="h-4 w-4 text-emerald-400" /> Studio Vault &amp; Specs (4)
          </button>
        </div>
      </div>

      {/* View Canvas */}
      {activeTab === "blueprints" ? (
        <TemplateManagerClient projects={projects} clients={clients} role={role} />
      ) : (
        <StudioVaultClient />
      )}
    </div>
  )
}
