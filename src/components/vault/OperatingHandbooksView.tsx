"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  DEFAULT_HANDBOOKS,
  OperatingHandbook,
} from "@/lib/vault_store"
import {
  BookOpen,
  Clock,
  CheckCircle2,
  ChevronRight,
  ShieldAlert,
  ArrowRight,
  FileCheck,
} from "lucide-react"

export function OperatingHandbooksView() {
  const [selectedHandbook, setSelectedHandbook] = useState<OperatingHandbook>(DEFAULT_HANDBOOKS[0])

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-700/80 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-foreground flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-emerald-400" /> Agency Operating Handbooks &amp; SOPs
          </h2>
          <p className="text-xs text-muted-foreground mt-1">
            Studio execution playbooks, client demo rules, sprint schedules, and QA handoff protocols.
          </p>
        </div>
        <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 text-xs px-3 py-1 font-mono">
          4 LIVE PLAYBOOKS
        </Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Col: Handbooks List */}
        <div className="space-y-2">
          {DEFAULT_HANDBOOKS.map(hb => {
            const isSelected = selectedHandbook.id === hb.id
            return (
              <button
                key={hb.id}
                type="button"
                onClick={() => setSelectedHandbook(hb)}
                className={`w-full text-left p-4 rounded-xl border transition-all ${
                  isSelected
                    ? "bg-slate-800/90 border-primary shadow-md text-foreground"
                    : "bg-slate-900/60 border-slate-800 hover:bg-slate-800/50 text-muted-foreground hover:text-foreground"
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <Badge variant="outline" className="text-[9px] py-0 text-primary border-primary/30">
                    {hb.category}
                  </Badge>
                  <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                    <Clock className="h-2.5 w-2.5" /> {hb.estimatedReadTime}
                  </span>
                </div>
                <h4 className="text-xs font-bold text-foreground line-clamp-1">{hb.title}</h4>
                <p className="text-[11px] text-muted-foreground mt-1 line-clamp-2">{hb.summary}</p>
              </button>
            )
          })}
        </div>

        {/* Right 2 Cols: Active Handbook Reading Canvas */}
        <div className="lg:col-span-2">
          <Card className="border-slate-800 bg-slate-900/80 shadow-xl">
            <CardHeader className="pb-4 border-b border-slate-800">
              <div className="flex items-center gap-2 mb-1">
                <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 text-[10px]">
                  STANDARD STUDIO OPERATING PROCEDURE
                </Badge>
                <span className="text-xs text-muted-foreground flex items-center gap-1 font-mono">
                  <Clock className="h-3 w-3" /> {selectedHandbook.estimatedReadTime}
                </span>
              </div>
              <CardTitle className="text-base font-bold text-foreground">{selectedHandbook.title}</CardTitle>
              <CardDescription>{selectedHandbook.summary}</CardDescription>
            </CardHeader>
            <CardContent className="pt-5 space-y-5 text-xs">
              {selectedHandbook.sections.map((sec, idx) => (
                <div key={idx} className="p-4 rounded-xl bg-slate-950/80 border border-slate-800/80 space-y-2">
                  <h5 className="font-bold text-foreground text-xs flex items-center gap-2">
                    <span className="h-5 w-5 rounded-full bg-primary/20 text-primary font-mono text-[10px] flex items-center justify-center font-bold">
                      {idx + 1}
                    </span>
                    {sec.heading}
                  </h5>
                  <p className="text-slate-300 text-[11px] leading-relaxed pl-7">
                    {sec.content}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
