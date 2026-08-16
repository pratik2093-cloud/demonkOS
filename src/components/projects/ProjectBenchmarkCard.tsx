"use client"

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { BarChart3, Clock, Calendar, Layers, TrendingUp, CheckCircle2 } from "lucide-react"
import { HISTORICAL_SERVICE_BENCHMARKS } from "@/lib/project_intelligence"

interface Props {
  serviceType: string
}

export function ProjectBenchmarkCard({ serviceType }: Props) {
  const benchmark =
    HISTORICAL_SERVICE_BENCHMARKS[serviceType] ||
    HISTORICAL_SERVICE_BENCHMARKS.DIGITAL_PRODUCT

  return (
    <Card className="border-slate-800 bg-slate-900/60 shadow-lg">
      <CardHeader className="py-3 px-4 border-b border-slate-800 bg-slate-950/60 flex flex-row items-center justify-between space-y-0 rounded-t-xl">
        <div>
          <CardTitle className="text-xs font-bold text-foreground flex items-center gap-1.5">
            <BarChart3 className="h-4 w-4 text-primary" /> Historical Studio Benchmarks ({benchmark.sampleCount} Projects)
          </CardTitle>
          <CardDescription className="text-[11px] text-muted-foreground">
            Aggregate reference data for {serviceType.replace("_", " ")} delivery
          </CardDescription>
        </div>
        <Badge variant="outline" className="text-[10px] border-slate-700 font-mono">
          Database Aggregate
        </Badge>
      </CardHeader>
      <CardContent className="p-4 space-y-3 text-xs">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-0.5">
            <span className="text-[10px] font-mono text-muted-foreground uppercase flex items-center gap-1">
              <Calendar className="h-3 w-3 text-primary" /> Avg. Duration
            </span>
            <p className="text-sm font-mono font-bold text-foreground">{benchmark.avgDurationWeeks} weeks</p>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-0.5">
            <span className="text-[10px] font-mono text-muted-foreground uppercase flex items-center gap-1">
              <Clock className="h-3 w-3 text-blue-400" /> Avg. Hours
            </span>
            <p className="text-sm font-mono font-bold text-foreground">{benchmark.avgTotalHours} hrs</p>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-0.5">
            <span className="text-[10px] font-mono text-muted-foreground uppercase flex items-center gap-1">
              <Layers className="h-3 w-3 text-purple-400" /> Avg. Revisions
            </span>
            <p className="text-sm font-mono font-bold text-foreground">{benchmark.avgRevisionRounds} rounds</p>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-0.5">
            <span className="text-[10px] font-mono text-muted-foreground uppercase flex items-center gap-1">
              <TrendingUp className="h-3 w-3 text-emerald-400" /> Avg. Net Margin
            </span>
            <p className="text-sm font-mono font-bold text-emerald-400">{benchmark.avgNetMarginPct}%</p>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-0.5 col-span-2 sm:col-span-2">
            <span className="text-[10px] font-mono text-muted-foreground uppercase flex items-center gap-1">
              <CheckCircle2 className="h-3 w-3 text-amber-400" /> Scope Expansion Variance
            </span>
            <p className="text-sm font-mono font-bold text-amber-400">+{benchmark.avgScopeVariancePct}% typical variance</p>
          </div>
        </div>
        <p className="text-[10px] text-muted-foreground italic">
          * Historical reference benchmarks are calculated deterministically across completed projects in the same discipline.
        </p>
      </CardContent>
    </Card>
  )
}
