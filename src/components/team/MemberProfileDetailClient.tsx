"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  TeamMemberDetailedProfile,
  MemberCompetencyItem,
  ALL_DESIGN_CAPABILITIES,
  OWNERSHIP_LEVELS,
  DesignPillar,
  OwnershipLevel,
} from "@/lib/resources_store"
import {
  Sparkles,
  Save,
  Check,
  Plus,
  Trash2,
  Calendar,
  Clock,
  User,
  Shield,
  Layers,
  ArrowLeft,
  Loader2,
  Cpu,
  Compass,
  Palette,
  Award,
  ChevronRight,
} from "lucide-react"
import { formatINR } from "@/lib/pricing"
import { cn } from "@/lib/utils"

interface Props {
  initialProfile: TeamMemberDetailedProfile
  currentRole: string
  timelogs?: any[]
}

export function MemberProfileDetailClient({ initialProfile, currentRole, timelogs = [] }: Props) {
  const router = useRouter()
  const [profile, setProfile] = useState<TeamMemberDetailedProfile>(initialProfile)
  const [isSaving, setIsSaving] = useState(false)
  const [savedNotice, setSavedNotice] = useState(false)

  // Add skill modal
  const [isAddSkillOpen, setIsAddSkillOpen] = useState(false)
  const [selectedCapabilityName, setSelectedCapabilityName] = useState<string>("UX Research & Strategy")
  const [newSkillLevel, setNewSkillLevel] = useState<OwnershipLevel>(3)

  const canEdit = ["DIRECTOR", "PM"].includes(currentRole)

  const handleUpdateLevel = (skillId: string, newLevel: OwnershipLevel) => {
    const levelSpec = OWNERSHIP_LEVELS.find(l => l.level === newLevel)!
    const updatedSkills = profile.skills.map(s =>
      s.skillId === skillId
        ? {
            ...s,
            level: newLevel,
            levelTag: levelSpec.tag,
            levelName: levelSpec.name,
          }
        : s
    )
    setProfile({ ...profile, skills: updatedSkills })
  }

  const handleRemoveSkill = (skillId: string) => {
    const updatedSkills = profile.skills.filter(s => s.skillId !== skillId)
    setProfile({ ...profile, skills: updatedSkills })
  }

  const handleAddSkillSubmit = () => {
    const capSpec = ALL_DESIGN_CAPABILITIES.find(c => c.name === selectedCapabilityName)
    const levelSpec = OWNERSHIP_LEVELS.find(l => l.level === newSkillLevel)!

    const newSkill: MemberCompetencyItem = {
      skillId: capSpec?.id || `sk-${Date.now()}`,
      skillName: selectedCapabilityName,
      pillar: capSpec?.pillar || "DIGITAL_DESIGN",
      level: newSkillLevel,
      levelTag: levelSpec.tag,
      levelName: levelSpec.name,
      verifiedProjectsCount: 1,
    }

    setProfile({
      ...profile,
      skills: [...profile.skills.filter(s => s.skillName !== selectedCapabilityName), newSkill],
    })
    setIsAddSkillOpen(false)
  }

  const handleSaveChanges = async () => {
    setIsSaving(true)
    try {
      const res = await fetch(`/api/team/${profile.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile),
      })
      if (res.ok) {
        setSavedNotice(true)
        setTimeout(() => setSavedNotice(false), 2500)
        router.refresh()
      }
    } catch (err) {
      console.error("Failed to update profile:", err)
    } finally {
      setIsSaving(false)
    }
  }

  // Group competencies by design pillar
  const digitalSkills = profile.skills.filter(s => s.pillar === "DIGITAL_DESIGN")
  const brandSkills = profile.skills.filter(s => s.pillar === "BRAND_DESIGN")
  const productSkills = profile.skills.filter(s => s.pillar === "PRODUCT_DESIGN")

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Breadcrumb & Save Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Link
          href="/dashboard/team"
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors font-semibold"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Team &amp; HR Hub
        </Link>

        <div className="flex items-center gap-2">
          {savedNotice && (
            <span className="text-xs text-emerald-400 font-semibold flex items-center gap-1">
              <Check className="h-4 w-4" /> Profile &amp; Capability Architecture Saved!
            </span>
          )}
          {canEdit && (
            <Button
              size="sm"
              onClick={handleSaveChanges}
              disabled={isSaving}
              className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold flex items-center gap-1.5 shadow-md h-9 text-xs"
            >
              {isSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              Save All Changes
            </Button>
          )}
        </div>
      </div>

      {/* HERO PROFILE CARD */}
      <Card className="border-slate-800 bg-slate-900/90 shadow-xl overflow-hidden">
        <div className="h-24 bg-gradient-to-r from-amber-500/20 via-primary/10 to-slate-900 border-b border-slate-800" />
        <CardContent className="p-6 pt-0 relative">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 -mt-12 mb-4">
            <div className="flex items-end gap-4">
              <div className="w-20 h-20 rounded-2xl bg-amber-500 text-slate-950 flex items-center justify-center font-black text-2xl shadow-xl border-4 border-slate-900 shrink-0">
                {profile.name.slice(0, 2).toUpperCase()}
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-xl font-bold text-foreground">{profile.name}</h1>
                  <Badge className="bg-primary/20 text-primary border-primary/40 text-xs">
                    {profile.role}
                  </Badge>
                  <Badge variant="outline" className="text-xs">
                    {profile.department}
                  </Badge>
                  <Badge variant="secondary" className="text-xs">
                    {profile.employmentType}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">{profile.email} • Joined {profile.joinedDate}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-right">
                <span className="text-[10px] text-muted-foreground block">Billing Rate</span>
                <span className="text-xs font-mono font-bold text-primary">{formatINR(profile.hourlyRateINR)}/hr</span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-right">
                <span className="text-[10px] text-muted-foreground block">Weekly Capacity</span>
                <span className="text-xs font-mono font-bold text-emerald-400">{profile.weeklyCapacityHours}h / week</span>
              </div>
            </div>
          </div>

          {/* Capability Architecture Focus Badges */}
          <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800/90 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-4">
            <div>
              <span className="text-[10px] text-muted-foreground uppercase font-mono tracking-wider block">Primary Capability</span>
              <span className="text-xs font-bold text-purple-400 flex items-center gap-1 mt-0.5">
                <Compass className="h-3.5 w-3.5" /> {profile.primaryCapability || "Digital Design"}
              </span>
            </div>

            <div>
              <span className="text-[10px] text-muted-foreground uppercase font-mono tracking-wider block">Secondary Capability</span>
              <span className="text-xs font-bold text-amber-400 flex items-center gap-1 mt-0.5">
                <Palette className="h-3.5 w-3.5" /> {profile.secondaryCapability || "Brand Design"}
              </span>
            </div>

            <div>
              <span className="text-[10px] text-muted-foreground uppercase font-mono tracking-wider block">Specialisation</span>
              <span className="text-xs font-bold text-foreground mt-0.5 block truncate">
                {profile.specialisation || "Interaction Design & Tokens"}
              </span>
            </div>

            <div>
              <span className="text-[10px] text-muted-foreground uppercase font-mono tracking-wider block">M.O.N.K. Strength</span>
              <span className="text-xs font-bold text-primary flex items-center gap-1 mt-0.5">
                <Layers className="h-3.5 w-3.5" /> {profile.monkStrength || "Nonconformist Design"}
              </span>
            </div>
          </div>

          <p className="text-xs text-slate-300 leading-relaxed max-w-3xl mt-3">
            {profile.bio || "No biography provided."}
          </p>
        </CardContent>
      </Card>

      {/* 4 TABS FOR PROFILE MANAGEMENT */}
      <Tabs defaultValue="skills" className="space-y-6">
        <div className="p-1.5 bg-slate-900/90 border border-slate-800 rounded-2xl shadow-md flex items-center justify-start overflow-x-auto hide-scrollbar">
          <TabsList className="bg-transparent gap-1">
            <TabsTrigger value="skills" className="flex items-center gap-1.5 text-xs px-3 py-2">
              <Sparkles className="h-4 w-4 text-primary" /> Capability Matrix ({profile.skills.length})
            </TabsTrigger>
            <TabsTrigger value="allocations" className="flex items-center gap-1.5 text-xs px-3 py-2">
              <Calendar className="h-4 w-4 text-emerald-400" /> 4-Week Allocations
            </TabsTrigger>
            <TabsTrigger value="timelogs" className="flex items-center gap-1.5 text-xs px-3 py-2">
              <Clock className="h-4 w-4 text-blue-400" /> Activity &amp; Timelogs
            </TabsTrigger>
            <TabsTrigger value="settings" className="flex items-center gap-1.5 text-xs px-3 py-2">
              <User className="h-4 w-4 text-amber-400" /> Member Details &amp; Rates
            </TabsTrigger>
          </TabsList>
        </div>

        {/* TAB 1: CAPABILITY MATRIX WITH L1-L5 OWNERSHIP LEVELS */}
        <TabsContent value="skills" className="space-y-6 animate-fade-in mt-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <Award className="h-4 w-4 text-emerald-400" /> L1–L5 Ownership Competency Model
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Evaluates project ownership capability (L1 Support → L2 Execute → L3 Own → L4 Lead → L5 Define).
              </p>
            </div>
            {canEdit && (
              <Button
                size="sm"
                onClick={() => setIsAddSkillOpen(true)}
                className="h-8 text-xs font-semibold bg-primary hover:bg-primary/90 text-primary-foreground flex items-center gap-1.5 shadow-sm"
              >
                <Plus className="h-3.5 w-3.5" /> Add Studio Capability
              </Button>
            )}
          </div>

          {/* DIGITAL DESIGN PILLAR */}
          {digitalSkills.length > 0 && (
            <Card className="border-slate-800 bg-slate-900/70 shadow-lg">
              <CardHeader className="pb-2 border-b border-slate-800">
                <CardTitle className="text-xs font-bold text-purple-400 flex items-center gap-1.5">
                  <Compass className="h-4 w-4" /> Digital Design Capabilities ({digitalSkills.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 divide-y divide-slate-800/60">
                {digitalSkills.map(skill => (
                  <div key={skill.skillId} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 first:pt-0 last:pb-0">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-foreground">{skill.skillName}</span>
                        <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 text-[10px] font-mono">
                          {skill.levelTag || `L${skill.level}`} — {skill.levelName || "Own"}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        {OWNERSHIP_LEVELS.find(l => l.level === skill.level)?.description}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {/* L1 to L5 Level Selector */}
                      <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
                        {OWNERSHIP_LEVELS.map(lvl => (
                          <button
                            key={lvl.level}
                            type="button"
                            disabled={!canEdit}
                            onClick={() => handleUpdateLevel(skill.skillId, lvl.level)}
                            className={cn(
                              "px-2 py-1 text-[10px] font-mono font-bold rounded transition-all",
                              skill.level === lvl.level
                                ? "bg-emerald-500 text-slate-950 shadow-sm"
                                : "text-muted-foreground hover:text-foreground hover:bg-slate-900"
                            )}
                          >
                            {lvl.tag}
                          </button>
                        ))}
                      </div>

                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => handleRemoveSkill(skill.skillId)}
                          className="p-1.5 text-muted-foreground hover:text-destructive rounded-lg hover:bg-slate-950 transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* BRAND DESIGN PILLAR */}
          {brandSkills.length > 0 && (
            <Card className="border-slate-800 bg-slate-900/70 shadow-lg">
              <CardHeader className="pb-2 border-b border-slate-800">
                <CardTitle className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                  <Palette className="h-4 w-4" /> Brand Design Capabilities ({brandSkills.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 divide-y divide-slate-800/60">
                {brandSkills.map(skill => (
                  <div key={skill.skillId} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 first:pt-0 last:pb-0">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-foreground">{skill.skillName}</span>
                        <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 text-[10px] font-mono">
                          {skill.levelTag || `L${skill.level}`} — {skill.levelName || "Own"}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        {OWNERSHIP_LEVELS.find(l => l.level === skill.level)?.description}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
                        {OWNERSHIP_LEVELS.map(lvl => (
                          <button
                            key={lvl.level}
                            type="button"
                            disabled={!canEdit}
                            onClick={() => handleUpdateLevel(skill.skillId, lvl.level)}
                            className={cn(
                              "px-2 py-1 text-[10px] font-mono font-bold rounded transition-all",
                              skill.level === lvl.level
                                ? "bg-emerald-500 text-slate-950 shadow-sm"
                                : "text-muted-foreground hover:text-foreground hover:bg-slate-900"
                            )}
                          >
                            {lvl.tag}
                          </button>
                        ))}
                      </div>

                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => handleRemoveSkill(skill.skillId)}
                          className="p-1.5 text-muted-foreground hover:text-destructive rounded-lg hover:bg-slate-950 transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* PRODUCT DESIGN PILLAR */}
          {productSkills.length > 0 && (
            <Card className="border-slate-800 bg-slate-900/70 shadow-lg">
              <CardHeader className="pb-2 border-b border-slate-800">
                <CardTitle className="text-xs font-bold text-blue-400 flex items-center gap-1.5">
                  <Cpu className="h-4 w-4" /> Product Design Capabilities ({productSkills.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 divide-y divide-slate-800/60">
                {productSkills.map(skill => (
                  <div key={skill.skillId} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 first:pt-0 last:pb-0">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-foreground">{skill.skillName}</span>
                        <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 text-[10px] font-mono">
                          {skill.levelTag || `L${skill.level}`} — {skill.levelName || "Own"}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        {OWNERSHIP_LEVELS.find(l => l.level === skill.level)?.description}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
                        {OWNERSHIP_LEVELS.map(lvl => (
                          <button
                            key={lvl.level}
                            type="button"
                            disabled={!canEdit}
                            onClick={() => handleUpdateLevel(skill.skillId, lvl.level)}
                            className={cn(
                              "px-2 py-1 text-[10px] font-mono font-bold rounded transition-all",
                              skill.level === lvl.level
                                ? "bg-emerald-500 text-slate-950 shadow-sm"
                                : "text-muted-foreground hover:text-foreground hover:bg-slate-900"
                            )}
                          >
                            {lvl.tag}
                          </button>
                        ))}
                      </div>

                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => handleRemoveSkill(skill.skillId)}
                          className="p-1.5 text-muted-foreground hover:text-destructive rounded-lg hover:bg-slate-950 transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* TAB 2: 4-WEEK ALLOCATIONS */}
        <TabsContent value="allocations" className="space-y-4 animate-fade-in mt-0">
          <Card className="border-slate-800 bg-slate-900/80 shadow-lg">
            <CardHeader className="pb-3 border-b border-slate-800">
              <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                <Calendar className="h-4 w-4 text-emerald-400" /> 4-Week Forward Allocation &amp; Bandwidth
              </CardTitle>
              <CardDescription>Live project assignments and weekly capacity tracking</CardDescription>
            </CardHeader>
            <CardContent className="p-5 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {profile.weeklyAllocations.map((alloc, idx) => (
                  <div key={idx} className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-foreground">{alloc.weekLabel}</span>
                      <Badge
                        variant={alloc.utilizationPct > 100 ? "destructive" : alloc.utilizationPct > 80 ? "warning" : "success"}
                        className="text-[10px] font-mono"
                      >
                        {alloc.utilizationPct}%
                      </Badge>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                        <span>Allocated: <strong>{alloc.allocatedHours}h</strong></span>
                        <span>Capacity: <strong>{alloc.capacityHours}h</strong></span>
                      </div>
                      <div className="w-full bg-slate-900 rounded-full h-1.5 overflow-hidden">
                        <div
                          className={cn(
                            "h-full rounded-full transition-all",
                            alloc.utilizationPct > 100 ? "bg-red-500" : alloc.utilizationPct > 80 ? "bg-amber-500" : "bg-emerald-500"
                          )}
                          style={{ width: `${Math.min(alloc.utilizationPct, 100)}%` }}
                        />
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-900 space-y-1">
                      <span className="text-[10px] text-muted-foreground block font-medium">Assigned Projects:</span>
                      {alloc.projects.map((proj, pIdx) => (
                        <div key={pIdx} className="text-[11px] flex items-center justify-between text-slate-300">
                          <span className="truncate max-w-[130px]">{proj.projectName}</span>
                          <span className="font-mono text-muted-foreground">{proj.hours}h</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 3: TIMELOGS & ACTIVITY */}
        <TabsContent value="timelogs" className="space-y-4 animate-fade-in mt-0">
          <Card className="border-slate-800 bg-slate-900/80 shadow-lg">
            <CardHeader className="pb-3 border-b border-slate-800">
              <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                <Clock className="h-4 w-4 text-blue-400" /> Active Stopwatch &amp; Timelogs
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5 space-y-4 text-xs">
              {profile.activeTask && (
                <div className="p-4 rounded-xl bg-slate-950/90 border border-emerald-500/30 flex items-center justify-between">
                  <div className="space-y-1">
                    <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping"></span> Currently Active Task
                    </span>
                    <h4 className="font-bold text-foreground text-sm">{profile.activeTask.taskName}</h4>
                    <p className="text-muted-foreground text-[11px]">{profile.activeTask.projectName}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-lg font-mono font-bold text-primary">
                      {Math.floor(profile.activeTask.timerSeconds / 3600)}h {Math.floor((profile.activeTask.timerSeconds % 3600) / 60)}m
                    </span>
                    <span className="text-[10px] text-muted-foreground block">Session Duration</span>
                  </div>
                </div>
              )}

              {timelogs && timelogs.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-slate-800 bg-slate-950/60">
                        <th className="text-left py-2 px-3 text-muted-foreground font-medium">Task</th>
                        <th className="text-left py-2 px-3 text-muted-foreground font-medium">Project</th>
                        <th className="text-left py-2 px-3 text-muted-foreground font-medium">Hours</th>
                        <th className="text-left py-2 px-3 text-muted-foreground font-medium">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {timelogs.map((tl: any) => (
                        <tr key={tl.id} className="hover:bg-slate-850/50">
                          <td className="py-2.5 px-3 font-semibold text-foreground">{tl.tasks?.name || "Direct Log"}</td>
                          <td className="py-2.5 px-3 text-muted-foreground">{tl.projects?.name || "Studio Project"}</td>
                          <td className="py-2.5 px-3 font-mono font-bold text-primary">{tl.hours_logged}h</td>
                          <td className="py-2.5 px-3 text-muted-foreground">{new Date(tl.created_at).toLocaleDateString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-muted-foreground text-[11px]">
                  No past timelogs recorded yet for this member.
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 4: MEMBER DETAILS & COMPENSATION */}
        <TabsContent value="settings" className="space-y-4 animate-fade-in mt-0">
          <Card className="border-slate-800 bg-slate-900/80 shadow-lg">
            <CardHeader className="pb-3 border-b border-slate-800">
              <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                <User className="h-4 w-4 text-amber-400" /> Member Employment &amp; Compensation Details
              </CardTitle>
              <CardDescription>Director &amp; PM access controls</CardDescription>
            </CardHeader>
            <CardContent className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label className="text-[11px]">Full Name</Label>
                  <Input
                    value={profile.name}
                    disabled={!canEdit}
                    onChange={e => setProfile({ ...profile, name: e.target.value })}
                    className="h-8 text-xs bg-slate-950"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-[11px]">Studio Role</Label>
                  <Input
                    value={profile.role}
                    disabled={!canEdit}
                    onChange={e => setProfile({ ...profile, role: e.target.value })}
                    className="h-8 text-xs bg-slate-950"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-[11px]">Billing Rate (INR/hour)</Label>
                  <Input
                    type="number"
                    value={profile.hourlyRateINR}
                    disabled={!canEdit}
                    onChange={e => setProfile({ ...profile, hourlyRateINR: Number(e.target.value) })}
                    className="h-8 text-xs bg-slate-950 font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-[11px]">Billing Rate (USD/hour)</Label>
                  <Input
                    type="number"
                    value={profile.hourlyRateUSD}
                    disabled={!canEdit}
                    onChange={e => setProfile({ ...profile, hourlyRateUSD: Number(e.target.value) })}
                    className="h-8 text-xs bg-slate-950 font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-[11px]">Primary Capability Pillar</Label>
                  <select
                    value={profile.primaryCapability || "Digital Design"}
                    disabled={!canEdit}
                    onChange={e => setProfile({ ...profile, primaryCapability: e.target.value as any })}
                    className="w-full h-8 rounded-md border border-input bg-slate-950 px-3 py-1 text-xs"
                  >
                    <option value="Digital Design">Digital Design</option>
                    <option value="Product Design">Product Design</option>
                    <option value="Brand Design">Brand Design</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <Label className="text-[11px]">M.O.N.K. Strength</Label>
                  <select
                    value={profile.monkStrength || "Nonconformist Design"}
                    disabled={!canEdit}
                    onChange={e => setProfile({ ...profile, monkStrength: e.target.value as any })}
                    className="w-full h-8 rounded-md border border-input bg-slate-950 px-3 py-1 text-xs"
                  >
                    <option value="Mindful Discovery">Mindful Discovery (Research &amp; Context)</option>
                    <option value="Organized Definition">Organized Definition (Synthesis &amp; Brief)</option>
                    <option value="Nonconformist Design">Nonconformist Design (Ideation &amp; Prototyping)</option>
                    <option value="Karma Delivery">Karma Delivery (Refinement &amp; Handoff)</option>
                  </select>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* ADD CAPABILITY MODAL */}
      {isAddSkillOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setIsAddSkillOpen(false)}
        >
          <div
            className="bg-slate-900 border border-primary/50 shadow-2xl rounded-2xl max-w-md w-full p-5 space-y-4 text-foreground"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-border/40">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <Plus className="h-4 w-4 text-primary" /> Add Studio Capability
              </h3>
              <button onClick={() => setIsAddSkillOpen(false)} className="p-1 rounded-lg text-muted-foreground hover:text-foreground">
                <Shield className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="space-y-1">
                <Label className="text-xs">Select deMONK Official Capability</Label>
                <select
                  value={selectedCapabilityName}
                  onChange={e => setSelectedCapabilityName(e.target.value)}
                  className="w-full h-9 rounded-md border border-input bg-slate-950 px-3 py-1 text-xs text-foreground"
                >
                  <optgroup label="Digital Design (13)">
                    {ALL_DESIGN_CAPABILITIES.filter(c => c.pillar === "DIGITAL_DESIGN").map(c => (
                      <option key={c.id} value={c.name}>{c.name}</option>
                    ))}
                  </optgroup>
                  <optgroup label="Brand Design (15)">
                    {ALL_DESIGN_CAPABILITIES.filter(c => c.pillar === "BRAND_DESIGN").map(c => (
                      <option key={c.id} value={c.name}>{c.name}</option>
                    ))}
                  </optgroup>
                  <optgroup label="Product Design (11)">
                    {ALL_DESIGN_CAPABILITIES.filter(c => c.pillar === "PRODUCT_DESIGN").map(c => (
                      <option key={c.id} value={c.name}>{c.name}</option>
                    ))}
                  </optgroup>
                </select>
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Initial Ownership Level</Label>
                <select
                  value={newSkillLevel}
                  onChange={e => setNewSkillLevel(Number(e.target.value) as OwnershipLevel)}
                  className="w-full h-9 rounded-md border border-input bg-slate-950 px-3 py-1 text-xs text-foreground font-mono"
                >
                  {OWNERSHIP_LEVELS.map(lvl => (
                    <option key={lvl.level} value={lvl.level}>
                      {lvl.tag} — {lvl.name} ({lvl.verb})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-border/30">
              <Button variant="ghost" size="sm" onClick={() => setIsAddSkillOpen(false)}>
                Cancel
              </Button>
              <Button size="sm" onClick={handleAddSkillSubmit} className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold">
                Add Capability
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
