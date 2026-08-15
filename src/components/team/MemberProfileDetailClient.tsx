"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  TeamMemberDetailedProfile,
  MemberSkillRating,
  DEFAULT_SKILL_TAXONOMY,
} from "@/lib/resources_store"
import { formatINR } from "@/lib/pricing"
import {
  Sparkles,
  Star,
  Plus,
  Trash2,
  Calendar,
  Layers,
  Clock,
  Briefcase,
  User,
  Phone,
  Mail,
  MapPin,
  Save,
  CheckCircle2,
  ArrowLeft,
  Loader2,
  Shield,
  Check,
  X,
  ExternalLink,
} from "lucide-react"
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
  const [newSkillCategory, setNewSkillCategory] = useState<MemberSkillRating["category"]>("DIGITAL_UIUX")
  const [newSkillName, setNewSkillName] = useState("")
  const [newSkillRating, setNewSkillRating] = useState(4)

  const canEdit = ["DIRECTOR", "PM"].includes(currentRole)

  const handleUpdateRating = (skillId: string, newRating: number) => {
    const updatedSkills = profile.skills.map(s =>
      s.skillId === skillId ? { ...s, rating: newRating } : s
    )
    setProfile({ ...profile, skills: updatedSkills })
  }

  const handleRemoveSkill = (skillId: string) => {
    const updatedSkills = profile.skills.filter(s => s.skillId !== skillId)
    setProfile({ ...profile, skills: updatedSkills })
  }

  const handleAddSkillSubmit = () => {
    if (!newSkillName.trim()) return
    const newSkill: MemberSkillRating = {
      skillId: `sk-${Date.now()}`,
      skillName: newSkillName.trim(),
      category: newSkillCategory,
      rating: newSkillRating,
      verifiedProjectsCount: 1,
    }
    setProfile({
      ...profile,
      skills: [...profile.skills, newSkill],
    })
    setIsAddSkillOpen(false)
    setNewSkillName("")
    setNewSkillRating(4)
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

  // Group skills by category
  const skillsByCategory = {
    DIGITAL_UIUX: profile.skills.filter(s => s.category === "DIGITAL_UIUX"),
    BRAND_IDENTITY: profile.skills.filter(s => s.category === "BRAND_IDENTITY"),
    INDUSTRIAL_CAD: profile.skills.filter(s => s.category === "INDUSTRIAL_CAD"),
    DEV_TECH: profile.skills.filter(s => s.category === "DEV_TECH"),
  }

  const categoryLabels: Record<string, string> = {
    DIGITAL_UIUX: "Digital Product & UI/UX",
    BRAND_IDENTITY: "Brand Identity & Visual Positioning",
    INDUSTRIAL_CAD: "Industrial Design & Hardware CAD",
    DEV_TECH: "Creative Technology & Engineering",
  }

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
              <Check className="h-4 w-4" /> Profile Updated Successfully!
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
        <div className="h-20 bg-gradient-to-r from-amber-500/20 via-primary/10 to-slate-900 border-b border-slate-800" />
        <CardContent className="p-6 pt-0 relative">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 -mt-10 mb-4">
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
                <span className="text-[10px] text-muted-foreground block">Base Capacity</span>
                <span className="text-xs font-mono font-bold text-emerald-400">{profile.weeklyCapacityHours}h / week</span>
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-300 leading-relaxed max-w-3xl mt-2">
            {profile.bio || "No biography provided."}
          </p>
        </CardContent>
      </Card>

      {/* 4 TABS FOR PROFILE MANAGEMENT */}
      <Tabs defaultValue="skills" className="space-y-6">
        <div className="p-1.5 bg-slate-900/90 border border-slate-800 rounded-2xl shadow-md flex items-center justify-start overflow-x-auto hide-scrollbar">
          <TabsList className="bg-transparent gap-1">
            <TabsTrigger value="skills" className="flex items-center gap-1.5 text-xs px-3 py-2">
              <Sparkles className="h-4 w-4 text-primary" /> Skill Matrix ({profile.skills.length})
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

        {/* TAB 1: EDITABLE SKILL MATRIX */}
        <TabsContent value="skills" className="space-y-6 animate-fade-in mt-0">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" /> Competency Ratings (1-5 Stars)
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Click any star rating to adjust proficiency level in real time.
              </p>
            </div>
            {canEdit && (
              <Button
                size="sm"
                onClick={() => setIsAddSkillOpen(true)}
                className="h-8 text-xs font-semibold bg-primary hover:bg-primary/90 text-primary-foreground flex items-center gap-1.5 shadow-sm"
              >
                <Plus className="h-3.5 w-3.5" /> Add Skill
              </Button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(Object.keys(skillsByCategory) as Array<keyof typeof skillsByCategory>).map(catKey => {
              const catSkills = skillsByCategory[catKey]
              if (catSkills.length === 0) return null

              return (
                <Card key={catKey} className="border-slate-800 bg-slate-900/70 shadow-lg">
                  <CardHeader className="pb-2 border-b border-slate-800">
                    <CardTitle className="text-xs font-bold text-primary flex items-center justify-between">
                      <span>{categoryLabels[catKey]}</span>
                      <Badge variant="outline" className="text-[10px] font-mono">
                        {catSkills.length} skills
                      </Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-3 space-y-3">
                    {catSkills.map(skill => (
                      <div
                        key={skill.skillId}
                        className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="space-y-1">
                          <span className="font-bold text-foreground">{skill.skillName}</span>
                          <span className="text-[10px] text-muted-foreground block">
                            Verified on {skill.verifiedProjectsCount} studio projects
                          </span>
                        </div>

                        <div className="flex items-center gap-3">
                          {/* 1-5 Star Interactive Selector */}
                          <div className="flex items-center gap-0.5">
                            {[1, 2, 3, 4, 5].map(star => (
                              <button
                                key={star}
                                type="button"
                                disabled={!canEdit}
                                onClick={() => handleUpdateRating(skill.skillId, star)}
                                className={cn(
                                  "p-1 rounded transition-transform hover:scale-110",
                                  star <= skill.rating ? "text-amber-400 fill-amber-400" : "text-slate-700"
                                )}
                              >
                                <Star
                                  className={cn(
                                    "h-3.5 w-3.5",
                                    star <= skill.rating && "fill-amber-400"
                                  )}
                                />
                              </button>
                            ))}
                          </div>

                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => handleRemoveSkill(skill.skillId)}
                              className="p-1 rounded hover:bg-destructive/20 text-muted-foreground hover:text-destructive"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </TabsContent>

        {/* TAB 2: 4-WEEK ALLOCATIONS */}
        <TabsContent value="allocations" className="space-y-4 animate-fade-in mt-0">
          <Card className="border-slate-800 bg-slate-900/80 shadow-lg">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                <Calendar className="h-4 w-4 text-emerald-400" /> 4-Week Project Bandwidth Schedule
              </CardTitle>
              <CardDescription>Live hours allocated across active studio milestones</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                {profile.weeklyAllocations.map((week, idx) => {
                  const isOver = week.allocatedHours > 40
                  return (
                    <div
                      key={idx}
                      className={cn(
                        "p-4 rounded-xl border space-y-2",
                        isOver
                          ? "bg-destructive/10 border-destructive/40 text-destructive"
                          : "bg-slate-950/80 border-slate-800 text-foreground"
                      )}
                    >
                      <span className="text-xs font-bold block">{week.weekLabel}</span>
                      <p className="text-lg font-mono font-black">{week.allocatedHours}h / 40h</p>
                      <span className="text-[10px] text-muted-foreground block">
                        {week.projects.length} Active Projects
                      </span>
                    </div>
                  )
                })}
              </div>

              {/* Projects Breakdown */}
              <div className="pt-3 space-y-2">
                <h4 className="text-xs font-bold text-foreground">Active Committed Projects:</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {profile.weeklyAllocations[0]?.projects.map((proj, i) => (
                    <div key={i} className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between">
                      <div>
                        <span className="font-bold text-foreground">{proj.projectName}</span>
                        <p className="text-[10px] text-muted-foreground">{proj.role}</p>
                      </div>
                      <Badge className="bg-primary/20 text-primary border-primary/30 font-mono text-[10px]">
                        {proj.hours} hrs/wk
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 3: TIMELOGS & ACTIVITY */}
        <TabsContent value="timelogs" className="space-y-4 animate-fade-in mt-0">
          <Card className="border-slate-800 bg-slate-900/80 shadow-lg">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                <Clock className="h-4 w-4 text-blue-400" /> Active Stopwatch &amp; Timelogs
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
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
                  No past timelogs recorded yet for this member. Detailed historical timelogs and billable client hours can also be filtered on the main Time Log dashboard.
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 4: MEMBER DETAILS & COMPENSATION */}
        <TabsContent value="settings" className="space-y-4 animate-fade-in mt-0">
          <Card className="border-slate-800 bg-slate-900/80 shadow-lg">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                <User className="h-4 w-4 text-amber-400" /> Member Employment &amp; Compensation Details
              </CardTitle>
              <CardDescription>Director &amp; PM access controls</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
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
                  <Label className="text-[11px]">Official Email</Label>
                  <Input
                    value={profile.email}
                    disabled={!canEdit}
                    onChange={e => setProfile({ ...profile, email: e.target.value })}
                    className="h-8 text-xs bg-slate-950"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-[11px]">Department</Label>
                  <select
                    value={profile.department}
                    disabled={!canEdit}
                    onChange={e => setProfile({ ...profile, department: e.target.value as any })}
                    className="w-full h-8 rounded-lg border border-slate-700 bg-slate-950 px-2.5 text-xs shadow-sm"
                  >
                    <option value="DIGITAL">Digital Product UI/UX</option>
                    <option value="BRAND">Brand Identity</option>
                    <option value="HARDWARE">Industrial Hardware &amp; CAD</option>
                    <option value="LEADERSHIP">Studio Leadership</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <Label className="text-[11px]">Employment Type</Label>
                  <select
                    value={profile.employmentType}
                    disabled={!canEdit}
                    onChange={e => setProfile({ ...profile, employmentType: e.target.value as any })}
                    className="w-full h-8 rounded-lg border border-slate-700 bg-slate-950 px-2.5 text-xs shadow-sm"
                  >
                    <option value="FULL_TIME">Full-Time Employee</option>
                    <option value="CONTRACTOR">Contractor / Specialist</option>
                    <option value="INTERN">Design Intern</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <Label className="text-[11px]">Hourly Billing Rate (INR ₹)</Label>
                  <Input
                    type="number"
                    value={profile.hourlyRateINR}
                    disabled={!canEdit}
                    onChange={e => setProfile({ ...profile, hourlyRateINR: Number(e.target.value) })}
                    className="h-8 text-xs bg-slate-950 font-mono text-primary"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-[11px]">Base Weekly Capacity (Hours)</Label>
                  <Input
                    type="number"
                    value={profile.weeklyCapacityHours}
                    disabled={!canEdit}
                    onChange={e => setProfile({ ...profile, weeklyCapacityHours: Number(e.target.value) })}
                    className="h-8 text-xs bg-slate-950 font-mono text-emerald-400"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-[11px]">Location / City</Label>
                  <Input
                    value={profile.location || ""}
                    disabled={!canEdit}
                    onChange={e => setProfile({ ...profile, location: e.target.value })}
                    className="h-8 text-xs bg-slate-950"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-[11px]">Contact Phone</Label>
                  <Input
                    value={profile.phone || ""}
                    disabled={!canEdit}
                    onChange={e => setProfile({ ...profile, phone: e.target.value })}
                    className="h-8 text-xs bg-slate-950"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-[11px]">Biography &amp; Core Expertise</Label>
                <textarea
                  rows={3}
                  value={profile.bio || ""}
                  disabled={!canEdit}
                  onChange={e => setProfile({ ...profile, bio: e.target.value })}
                  className="w-full text-xs rounded-xl border border-slate-800 bg-slate-950 p-3 leading-relaxed outline-none resize-none text-slate-200"
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* ── ADD SKILL MODAL ── */}
      {isAddSkillOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="bg-slate-900 border border-slate-700/90 shadow-2xl rounded-2xl w-full max-w-md overflow-hidden animate-scale-in">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" /> Add Skill to Profile
              </h3>
              <button
                type="button"
                onClick={() => setIsAddSkillOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-800 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-4 space-y-3 text-xs">
              <div className="space-y-1">
                <Label className="text-[11px]">Discipline Category</Label>
                <select
                  value={newSkillCategory}
                  onChange={e => setNewSkillCategory(e.target.value as any)}
                  className="w-full h-9 rounded-lg border border-slate-700 bg-slate-950 px-2.5 text-xs shadow-sm"
                >
                  <option value="DIGITAL_UIUX">Digital Product UI/UX</option>
                  <option value="BRAND_IDENTITY">Brand Identity</option>
                  <option value="INDUSTRIAL_CAD">Industrial CAD &amp; Hardware</option>
                  <option value="DEV_TECH">Creative Tech &amp; Engineering</option>
                </select>
              </div>

              <div className="space-y-1">
                <Label className="text-[11px]">Skill Name *</Label>
                <Input
                  placeholder="e.g. Three.js / WebGL / SolidWorks CAD"
                  value={newSkillName}
                  onChange={e => setNewSkillName(e.target.value)}
                  className="h-9 text-xs bg-slate-950"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-[11px]">Initial Proficiency Rating (1 to 5 Stars)</Label>
                <div className="flex items-center gap-1 pt-1">
                  {[1, 2, 3, 4, 5].map(star => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setNewSkillRating(star)}
                      className={cn(
                        "p-1.5 rounded transition-transform hover:scale-110",
                        star <= newSkillRating ? "text-amber-400 fill-amber-400" : "text-slate-700"
                      )}
                    >
                      <Star className={cn("h-4 w-4", star <= newSkillRating && "fill-amber-400")} />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-3 bg-slate-950/60 border-t border-slate-800 flex items-center justify-end gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsAddSkillOpen(false)}
                className="text-xs text-muted-foreground"
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleAddSkillSubmit}
                className="bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold shadow-sm"
              >
                Add Skill
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
