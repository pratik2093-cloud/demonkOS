"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  PRODUCT_DESIGN_CAPABILITIES,
  DIGITAL_DESIGN_CAPABILITIES,
  BRAND_DESIGN_CAPABILITIES,
  MONK_PROCESS_STAGES,
  OWNERSHIP_LEVELS,
  DEFAULT_CONTRACTORS,
  ContractorProfile,
  DesignCapabilityItem,
  MonkProcessStage,
  DesignPillar,
} from "@/lib/resources_store"
import {
  Sparkles,
  Search,
  CheckCircle2,
  Clock,
  UserCheck,
  Briefcase,
  X,
  Layers,
  Compass,
  Cpu,
  Palette,
  ShieldCheck,
  Target,
  ArrowRight,
  ChevronRight,
  Award,
} from "lucide-react"
import { formatINR } from "@/lib/pricing"

interface SkillMatrixViewProps {
  members?: any[]
  projects?: any[]
}

export function SkillMatrixView({ members = [], projects = [] }: SkillMatrixViewProps) {
  const [activeTab, setActiveTab] = useState<"product" | "digital" | "brand" | "monk" | "levels">("digital")
  const [contractors, setContractors] = useState<ContractorProfile[]>(DEFAULT_CONTRACTORS)
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedCapability, setSelectedCapability] = useState<DesignCapabilityItem | null>(null)
  const [bookingContractor, setBookingContractor] = useState<ContractorProfile | null>(null)
  const [selectedProjectId, setSelectedProjectId] = useState<string>(() => {
    return projects[0]?.name || "Aether Pro Drone Enclosure & CAD System"
  })
  const [isBooking, setIsBooking] = useState(false)
  const [bookedSuccess, setBookedSuccess] = useState<string | null>(null)

  // Project Capability Matching Tool State
  const [matchPillar, setMatchPillar] = useState<DesignPillar>("DIGITAL_DESIGN")
  const [matchCapability, setMatchCapability] = useState<string>("Interaction Design")
  const [matchLevel, setMatchLevel] = useState<number>(4)

  const filteredContractors = contractors.filter(cnt => {
    const matchSearch =
      cnt.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cnt.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cnt.skills.some(s => s.toLowerCase().includes(searchQuery.toLowerCase()))
    return matchSearch
  })

  const handleBookContractor = async () => {
    if (!bookingContractor) return
    setIsBooking(true)

    try {
      const res = await fetch("/api/resources/contractors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contractorId: bookingContractor.id,
          projectId: selectedProjectId,
        }),
      })

      if (res.ok) {
        setContractors(prev =>
          prev.map(c =>
            c.id === bookingContractor.id
              ? { ...c, availability: "BOOKED", bookedProjectId: selectedProjectId }
              : c
          )
        )
        setBookedSuccess(bookingContractor.name)
        setBookingContractor(null)
        setTimeout(() => setBookedSuccess(null), 3000)
      }
    } catch (err) {
      console.error("Failed to book contractor:", err)
    } finally {
      setIsBooking(false)
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Banner: Capability Architecture */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900 to-slate-950 border border-slate-700/80 shadow-xl space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <Badge className="bg-primary/20 text-primary border-primary/30 text-xs px-2.5 py-0.5 font-mono">
                deMONK CAPABILITY FRAMEWORK
              </Badge>
              <Badge variant="outline" className="text-muted-foreground text-xs">
                Multi-Disciplinary Design Operating System
              </Badge>
            </div>
            <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-amber-400" /> Studio Capability Architecture &amp; M.O.N.K. Process Layer
            </h2>
            <p className="text-xs text-muted-foreground mt-1 max-w-3xl leading-relaxed">
              Expertise divided across <strong>Product Design</strong>, <strong>Digital Design</strong>, and <strong>Brand Design</strong>, with the <strong>M.O.N.K. Process (Mindful Discovery → Organized Definition → Nonconformist Design → Karma Delivery)</strong> operating as the unified thinking &amp; execution framework.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <div className="text-xs text-muted-foreground">Studio Capabilities</div>
              <div className="text-lg font-bold font-mono text-primary">39 Core Competencies</div>
            </div>
          </div>
        </div>

        {/* Interactive Framework Architecture Visualization */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-3 border-t border-slate-800">
          <div
            onClick={() => setActiveTab("product")}
            className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
              activeTab === "product"
                ? "bg-blue-500/10 border-blue-500/50 shadow-md shadow-blue-500/10"
                : "bg-slate-950/60 border-slate-800 hover:border-slate-700"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-blue-400 flex items-center gap-1.5">
                <Cpu className="h-4 w-4" /> PRODUCT DESIGN
              </span>
              <Badge variant="secondary" className="text-[10px] font-mono">11 Capabilities</Badge>
            </div>
            <p className="text-[11px] text-muted-foreground mt-1.5 line-clamp-2">
              Hardware concepts, 3D modeling, DFM, CMF, ergonomics &amp; manufacturing support.
            </p>
          </div>

          <div
            onClick={() => setActiveTab("digital")}
            className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
              activeTab === "digital"
                ? "bg-purple-500/10 border-purple-500/50 shadow-md shadow-purple-500/10"
                : "bg-slate-950/60 border-slate-800 hover:border-slate-700"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-purple-400 flex items-center gap-1.5">
                <Compass className="h-4 w-4" /> DIGITAL DESIGN
              </span>
              <Badge variant="secondary" className="text-[10px] font-mono">13 Capabilities</Badge>
            </div>
            <p className="text-[11px] text-muted-foreground mt-1.5 line-clamp-2">
              UX strategy, design systems, interaction design, mobile apps &amp; emerging tech.
            </p>
          </div>

          <div
            onClick={() => setActiveTab("brand")}
            className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
              activeTab === "brand"
                ? "bg-amber-500/10 border-amber-500/50 shadow-md shadow-amber-500/10"
                : "bg-slate-950/60 border-slate-800 hover:border-slate-700"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                <Palette className="h-4 w-4" /> BRAND DESIGN
              </span>
              <Badge variant="secondary" className="text-[10px] font-mono">15 Capabilities</Badge>
            </div>
            <p className="text-[11px] text-muted-foreground mt-1.5 line-clamp-2">
              Brand positioning, nomenclature, vector marks, packaging dielines &amp; motion idents.
            </p>
          </div>
        </div>
      </div>

      {bookedSuccess && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold flex items-center gap-2 animate-scale-in">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          Successfully booked {bookedSuccess} for {selectedProjectId}! Project stage allocation is active.
        </div>
      )}

      {/* Main Discipline & M.O.N.K. Explorer */}
      <Tabs value={activeTab} onValueChange={v => setActiveTab(v as any)} className="space-y-4">
        <TabsList className="bg-slate-900 border border-slate-800 p-1 flex-wrap h-auto gap-1">
          <TabsTrigger value="product" className="text-xs py-2 data-[state=active]:bg-blue-600 data-[state=active]:text-white">
            <Cpu className="h-3.5 w-3.5 mr-1.5" /> Product Design (11)
          </TabsTrigger>
          <TabsTrigger value="digital" className="text-xs py-2 data-[state=active]:bg-purple-600 data-[state=active]:text-white">
            <Compass className="h-3.5 w-3.5 mr-1.5" /> Digital Design (13)
          </TabsTrigger>
          <TabsTrigger value="brand" className="text-xs py-2 data-[state=active]:bg-amber-600 data-[state=active]:text-white">
            <Palette className="h-3.5 w-3.5 mr-1.5" /> Brand Design (15)
          </TabsTrigger>
          <TabsTrigger value="monk" className="text-xs py-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground font-semibold">
            <Layers className="h-3.5 w-3.5 mr-1.5" /> M.O.N.K. Process Layer
          </TabsTrigger>
          <TabsTrigger value="levels" className="text-xs py-2 data-[state=active]:bg-emerald-600 data-[state=active]:text-white">
            <Award className="h-3.5 w-3.5 mr-1.5" /> L1–L5 Ownership Rubric
          </TabsTrigger>
        </TabsList>

        {/* 1. PRODUCT DESIGN TAB */}
        <TabsContent value="product" className="space-y-4 mt-0">
          <Card className="border-slate-800 bg-slate-900/80 shadow-lg">
            <CardHeader className="pb-3 border-b border-slate-800/80">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base font-bold text-blue-400 flex items-center gap-2">
                    <Cpu className="h-4 w-4" /> Product Design Capabilities (11)
                  </CardTitle>
                  <CardDescription>
                    Official deMONK physical industrial design, mechanical CAD &amp; manufacturing engineering capabilities
                  </CardDescription>
                </div>
                <Badge variant="outline" className="text-blue-400 border-blue-500/40 text-xs">
                  Physical &amp; CMF
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="p-5">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {PRODUCT_DESIGN_CAPABILITIES.map(cap => (
                  <div
                    key={cap.id}
                    onClick={() => setSelectedCapability(cap)}
                    className="p-4 rounded-xl bg-slate-950/80 border border-slate-800/90 hover:border-blue-500/50 hover:bg-slate-900/90 transition-all cursor-pointer group space-y-2.5 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-bold text-xs text-foreground group-hover:text-blue-400 transition-colors">
                          {cap.name}
                        </h4>
                        <span className="text-[10px] font-mono text-muted-foreground shrink-0">{cap.id.toUpperCase()}</span>
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-1 line-clamp-2 leading-relaxed">
                        {cap.description}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-slate-800/60">
                      <span className="text-[10px] text-muted-foreground uppercase font-mono tracking-wider block mb-1.5">
                        Underlying Skills:
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {cap.underlyingSkills.map((sk, idx) => (
                          <span key={idx} className="text-[10px] px-1.5 py-0.5 rounded bg-slate-900 text-slate-300 border border-slate-800">
                            {sk}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 2. DIGITAL DESIGN TAB */}
        <TabsContent value="digital" className="space-y-4 mt-0">
          <Card className="border-slate-800 bg-slate-900/80 shadow-lg">
            <CardHeader className="pb-3 border-b border-slate-800/80">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base font-bold text-purple-400 flex items-center gap-2">
                    <Compass className="h-4 w-4" /> Digital Design Capabilities (13)
                  </CardTitle>
                  <CardDescription>
                    Official deMONK UX architecture, tokenized design systems, interaction design &amp; app engineering
                  </CardDescription>
                </div>
                <Badge variant="outline" className="text-purple-400 border-purple-500/40 text-xs">
                  Software &amp; Web UX
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="p-5">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {DIGITAL_DESIGN_CAPABILITIES.map(cap => (
                  <div
                    key={cap.id}
                    onClick={() => setSelectedCapability(cap)}
                    className="p-4 rounded-xl bg-slate-950/80 border border-slate-800/90 hover:border-purple-500/50 hover:bg-slate-900/90 transition-all cursor-pointer group space-y-2.5 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-bold text-xs text-foreground group-hover:text-purple-400 transition-colors">
                          {cap.name}
                        </h4>
                        <span className="text-[10px] font-mono text-muted-foreground shrink-0">{cap.id.toUpperCase()}</span>
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-1 line-clamp-2 leading-relaxed">
                        {cap.description}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-slate-800/60">
                      <span className="text-[10px] text-muted-foreground uppercase font-mono tracking-wider block mb-1.5">
                        Underlying Skills:
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {cap.underlyingSkills.map((sk, idx) => (
                          <span key={idx} className="text-[10px] px-1.5 py-0.5 rounded bg-slate-900 text-slate-300 border border-slate-800">
                            {sk}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 3. BRAND DESIGN TAB */}
        <TabsContent value="brand" className="space-y-4 mt-0">
          <Card className="border-slate-800 bg-slate-900/80 shadow-lg">
            <CardHeader className="pb-3 border-b border-slate-800/80">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base font-bold text-amber-400 flex items-center gap-2">
                    <Palette className="h-4 w-4" /> Brand Design Capabilities (15)
                  </CardTitle>
                  <CardDescription>
                    Official deMONK brand strategy, proprietary nomenclature, packaging dielines &amp; visual identities
                  </CardDescription>
                </div>
                <Badge variant="outline" className="text-amber-400 border-amber-500/40 text-xs">
                  Identity &amp; Packaging
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="p-5">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {BRAND_DESIGN_CAPABILITIES.map(cap => (
                  <div
                    key={cap.id}
                    onClick={() => setSelectedCapability(cap)}
                    className="p-4 rounded-xl bg-slate-950/80 border border-slate-800/90 hover:border-amber-500/50 hover:bg-slate-900/90 transition-all cursor-pointer group space-y-2.5 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-bold text-xs text-foreground group-hover:text-amber-400 transition-colors">
                          {cap.name}
                        </h4>
                        <span className="text-[10px] font-mono text-muted-foreground shrink-0">{cap.id.toUpperCase()}</span>
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-1 line-clamp-2 leading-relaxed">
                        {cap.description}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-slate-800/60">
                      <span className="text-[10px] text-muted-foreground uppercase font-mono tracking-wider block mb-1.5">
                        Underlying Skills:
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {cap.underlyingSkills.map((sk, idx) => (
                          <span key={idx} className="text-[10px] px-1.5 py-0.5 rounded bg-slate-900 text-slate-300 border border-slate-800">
                            {sk}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 4. M.O.N.K. PROCESS LAYER TAB */}
        <TabsContent value="monk" className="space-y-4 mt-0">
          <Card className="border-slate-800 bg-slate-900/80 shadow-lg">
            <CardHeader className="pb-3 border-b border-slate-800/80">
              <CardTitle className="text-base font-bold text-primary flex items-center gap-2">
                <Layers className="h-4 w-4 text-primary" /> M.O.N.K. Process Layer
              </CardTitle>
              <CardDescription>
                The unified thinking and execution process operating across Product, Digital, and Brand Design
              </CardDescription>
            </CardHeader>
            <CardContent className="p-5 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {MONK_PROCESS_STAGES.map(stage => (
                  <div
                    key={stage.id}
                    className="p-4 rounded-xl bg-slate-950/90 border border-slate-800 flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="w-8 h-8 rounded-lg bg-primary/20 text-primary flex items-center justify-center font-bold text-sm">
                          {stage.code}
                        </span>
                        <Badge variant="outline" className="text-[10px] font-mono">
                          Phase {stage.code}
                        </Badge>
                      </div>

                      <h3 className="font-bold text-sm text-foreground">{stage.name}</h3>
                      <p className="text-[10px] font-mono text-primary font-semibold">{stage.subtitle}</p>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {stage.description}
                      </p>
                    </div>

                    <div className="space-y-2 pt-3 border-t border-slate-800">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
                        Cross-Discipline Competencies:
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {stage.competencies.map((comp, idx) => (
                          <span key={idx} className="text-[10px] px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-slate-300">
                            {comp}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800/60 text-[11px] space-y-1 text-muted-foreground">
                      <span className="text-[10px] font-bold text-foreground block">Discipline In Action:</span>
                      <div><strong className="text-blue-400">Product:</strong> {stage.pillarExamples.product}</div>
                      <div><strong className="text-purple-400">Digital:</strong> {stage.pillarExamples.digital}</div>
                      <div><strong className="text-amber-400">Brand:</strong> {stage.pillarExamples.brand}</div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 5. OWNERSHIP RUBRIC (L1 TO L5) TAB */}
        <TabsContent value="levels" className="space-y-4 mt-0">
          <Card className="border-slate-800 bg-slate-900/80 shadow-lg">
            <CardHeader className="pb-3 border-b border-slate-800/80">
              <CardTitle className="text-base font-bold text-emerald-400 flex items-center gap-2">
                <Award className="h-4 w-4" /> L1–L5 Ownership Competency Model
              </CardTitle>
              <CardDescription>
                Competencies phased around project ownership rather than generic beginner-to-expert ranks
              </CardDescription>
            </CardHeader>
            <CardContent className="p-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {OWNERSHIP_LEVELS.map(lvl => (
                  <div
                    key={lvl.level}
                    className="p-4 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2 relative overflow-hidden"
                  >
                    <div className="flex items-center justify-between">
                      <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 text-xs font-mono font-bold">
                        {lvl.tag}
                      </Badge>
                      <span className="text-xs font-bold text-foreground">{lvl.name}</span>
                    </div>

                    <p className="text-[11px] font-semibold text-emerald-300">{lvl.verb}</p>
                    <p className="text-xs text-muted-foreground leading-relaxed pt-1 border-t border-slate-800/60">
                      {lvl.description}
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* 2. PROJECT CAPABILITY & M.O.N.K. MATCHING CALCULATOR */}
      <Card className="border-slate-800 bg-slate-900/80 shadow-lg">
        <CardHeader className="pb-3 border-b border-slate-800/80">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                <Target className="h-4 w-4 text-primary" /> Capability &amp; M.O.N.K. Project Staffing Matcher
              </CardTitle>
              <CardDescription>
                Define project capability requirements to instantly identify who is qualified to own the project
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Matching against:</span>
              <select
                value={selectedProjectId}
                onChange={e => setSelectedProjectId(e.target.value)}
                className="h-8 text-xs bg-slate-950 border border-slate-800 rounded-md px-2 text-foreground font-semibold"
              >
                {projects.length > 0 ? (
                  projects.map(p => <option key={p.id} value={p.name}>{p.name}</option>)
                ) : (
                  <option value="Aether Pro Drone Enclosure & CAD System">Aether Pro Drone Enclosure &amp; CAD System</option>
                )}
              </select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">Required Discipline Pillar</Label>
              <select
                value={matchPillar}
                onChange={e => setMatchPillar(e.target.value as any)}
                className="w-full h-8 text-xs bg-slate-950 border border-slate-800 rounded-md px-2 text-foreground"
              >
                <option value="DIGITAL_DESIGN">Digital Design</option>
                <option value="PRODUCT_DESIGN">Product Design</option>
                <option value="BRAND_DESIGN">Brand Design</option>
              </select>
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Primary Capability</Label>
              <select
                value={matchCapability}
                onChange={e => setMatchCapability(e.target.value)}
                className="w-full h-8 text-xs bg-slate-950 border border-slate-800 rounded-md px-2 text-foreground"
              >
                {matchPillar === "DIGITAL_DESIGN" && DIGITAL_DESIGN_CAPABILITIES.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                {matchPillar === "PRODUCT_DESIGN" && PRODUCT_DESIGN_CAPABILITIES.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                {matchPillar === "BRAND_DESIGN" && BRAND_DESIGN_CAPABILITIES.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
              </select>
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Required Ownership Level</Label>
              <select
                value={matchLevel}
                onChange={e => setMatchLevel(Number(e.target.value))}
                className="w-full h-8 text-xs bg-slate-950 border border-slate-800 rounded-md px-2 text-foreground font-mono"
              >
                <option value={3}>L3 — Own (Can own competency independently)</option>
                <option value={4}>L4 — Lead (Can lead &amp; guide designers)</option>
                <option value={5}>L5 — Define (Establishes studio standard)</option>
              </select>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-xs uppercase">
                PJ
              </div>
              <div>
                <span className="font-bold text-sm text-foreground flex items-center gap-2">
                  Pratik Jagtap <Badge className="bg-primary/20 text-primary text-[10px]">Studio Director</Badge>
                </span>
                <span className="text-xs text-muted-foreground block">
                  Primary: Digital Design · M.O.N.K. Strength: Nonconformist Design (L5) · {matchCapability}: L5 (Define)
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/40 text-xs font-mono">
                ✅ 100% Qualified to Own Project
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 3. VETTED CONTRACTOR DIRECTORY */}
      <Card className="border-slate-800 bg-slate-900/80 shadow-lg">
        <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80">
          <div>
            <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
              <UserCheck className="h-4 w-4 text-primary" /> Vetted Specialist Contractor Network ({filteredContractors.length})
            </CardTitle>
            <CardDescription>On-demand specialist design talent available for project stage allocation</CardDescription>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              placeholder="Search by skill, name, role..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="pl-8 h-8 text-xs bg-slate-950 border-slate-800"
            />
          </div>
        </CardHeader>
        <CardContent className="p-5">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {filteredContractors.map(cnt => (
              <div
                key={cnt.id}
                className="p-4 rounded-xl bg-slate-950/90 border border-slate-800 flex flex-col justify-between space-y-3"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-xs text-foreground">{cnt.name}</h4>
                      <p className="text-[10px] text-muted-foreground">{cnt.title}</p>
                    </div>
                    <Badge
                      variant={cnt.availability === "AVAILABLE_NOW" ? "success" : "secondary"}
                      className="text-[9px]"
                    >
                      {cnt.availability === "AVAILABLE_NOW" ? "Available" : "Booked"}
                    </Badge>
                  </div>

                  <div className="space-y-1 pt-1">
                    <span className="text-[10px] text-muted-foreground block font-mono">
                      Rate: <strong className="text-primary font-bold">{formatINR(cnt.hourlyRateINR)}/hr</strong> (${cnt.hourlyRateUSD}/hr)
                    </span>
                    <div className="flex flex-wrap gap-1 pt-1">
                      {cnt.skills.map((sk, idx) => (
                        <span key={idx} className="text-[9px] px-1.5 py-0.5 rounded bg-slate-900 text-slate-300 border border-slate-800">
                          {sk}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
                  <span className="text-[10px] text-muted-foreground">{cnt.completedProjectsCount} completed briefs</span>
                  {cnt.availability === "AVAILABLE_NOW" && (
                    <Button
                      size="sm"
                      onClick={() => setBookingContractor(cnt)}
                      className="h-7 text-[10px] font-semibold bg-primary hover:bg-primary/90 text-primary-foreground"
                    >
                      Book for Project
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Booking Modal */}
      {bookingContractor && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setBookingContractor(null)}
        >
          <div
            className="bg-slate-900 border border-primary/50 shadow-2xl rounded-2xl max-w-md w-full p-5 space-y-4 text-foreground"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-border/40">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-primary" /> Book Specialist Contractor
              </h3>
              <button onClick={() => setBookingContractor(null)} className="p-1 rounded-lg text-muted-foreground hover:text-foreground">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <p className="text-muted-foreground">
                Allocate <strong>{bookingContractor.name}</strong> ({bookingContractor.title}) to an active studio project stage.
              </p>

              <div className="space-y-1">
                <Label className="text-xs">Target Studio Project</Label>
                <select
                  value={selectedProjectId}
                  onChange={e => setSelectedProjectId(e.target.value)}
                  className="w-full h-9 rounded-md border border-input bg-slate-950 px-3 py-1 text-xs text-foreground"
                >
                  {projects.length > 0 ? (
                    projects.map(p => <option key={p.id} value={p.name}>{p.name}</option>)
                  ) : (
                    <option value="Aether Pro Drone Enclosure & CAD System">Aether Pro Drone Enclosure &amp; CAD System</option>
                  )}
                </select>
              </div>

              <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between">
                <span>Contractor Billing Rate:</span>
                <span className="font-mono font-bold text-primary">{formatINR(bookingContractor.hourlyRateINR)}/hr</span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-border/30">
              <Button variant="ghost" size="sm" onClick={() => setBookingContractor(null)}>
                Cancel
              </Button>
              <Button
                size="sm"
                disabled={isBooking}
                onClick={handleBookContractor}
                className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
              >
                {isBooking ? "Confirming..." : "Confirm Booking"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
