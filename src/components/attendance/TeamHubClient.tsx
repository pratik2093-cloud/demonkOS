"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Users,
  Calendar,
  CheckCircle2,
  XCircle,
  Clock,
  AlertCircle,
  Plus,
  Send,
  UserPlus,
  Loader2,
  Shield,
  Sparkles,
  Layers,
  Key,
  Copy,
  Check,
  Eye,
  EyeOff,
  RefreshCw,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { ResourceHeatmapView } from "@/components/resources/ResourceHeatmapView"
import { SkillMatrixView } from "@/components/resources/SkillMatrixView"

interface TeamMember {
  id: string
  name: string
  role: string
  email: string
  supabase_id?: string
  avatar_url?: string
}

interface AttendanceRecord {
  id: string
  user_id: string
  date: string
  check_in: string | null
  check_out: string | null
  status: string
  notes: string | null
}

interface LeaveRequest {
  id: string
  user_id: string
  leave_type: string
  start_date: string
  end_date: string
  reason: string | null
  status: string
  approved_by: string | null
  created_at: string
}

interface TeamHubClientProps {
  currentUserId: string
  currentUserSupabaseId?: string
  role: string
  members: TeamMember[]
  initialAttendance: AttendanceRecord[]
  initialLeaves: LeaveRequest[]
  projects?: any[]
  tasks?: any[]
}

export function TeamHubClient({
  currentUserId,
  currentUserSupabaseId,
  role,
  members: initialMembers,
  initialAttendance,
  initialLeaves,
  projects = [],
  tasks = [],
}: TeamHubClientProps) {
  const router = useRouter()
  const isManager = ["DIRECTOR", "PM"].includes(role)

  const [members, setMembers] = useState<TeamMember[]>(initialMembers)
  const [attendance, setAttendance] = useState<AttendanceRecord[]>(initialAttendance)
  const [leaves, setLeaves] = useState<LeaveRequest[]>(initialLeaves)

  const [prevInitMembers, setPrevInitMembers] = useState(initialMembers)
  if (prevInitMembers !== initialMembers) {
    setPrevInitMembers(initialMembers)
    setMembers(initialMembers)
  }
  const [prevInitAttendance, setPrevInitAttendance] = useState(initialAttendance)
  if (prevInitAttendance !== initialAttendance) {
    setPrevInitAttendance(initialAttendance)
    setAttendance(initialAttendance)
  }
  const [prevInitLeaves, setPrevInitLeaves] = useState(initialLeaves)
  if (prevInitLeaves !== initialLeaves) {
    setPrevInitLeaves(initialLeaves)
    setLeaves(initialLeaves)
  }

  // Leave form
  const [showLeaveForm, setShowLeaveForm] = useState(false)
  const [leaveType, setLeaveType] = useState("CASUAL")
  const [startDate, setStartDate] = useState(new Date().toISOString().split("T")[0])
  const [endDate, setEndDate] = useState(new Date().toISOString().split("T")[0])
  const [reason, setReason] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState("")

  // Add Member Form State & Automated Auth
  const [showAddMember, setShowAddMember] = useState(false)
  const [newMemberName, setNewMemberName] = useState("")
  const [newMemberEmail, setNewMemberEmail] = useState("")
  const [newMemberRole, setNewMemberRole] = useState("DESIGNER")
  const [newMemberPassword, setNewMemberPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [isAddingMember, setIsAddingMember] = useState(false)
  const [addMemberError, setAddMemberError] = useState("")
  const [createdCredentials, setCreatedCredentials] = useState<{
    email: string
    password: string
    name: string
    role: string
    loginUrl: string
  } | null>(null)
  const [copiedCredentials, setCopiedCredentials] = useState(false)

  // Reset Password Modal State
  const [resetModalMember, setResetModalMember] = useState<TeamMember | null>(null)
  const [resetCustomPassword, setResetCustomPassword] = useState("")
  const [isResettingPassword, setIsResettingPassword] = useState(false)
  const [resetError, setResetError] = useState("")
  const [resetSuccessData, setResetSuccessData] = useState<{
    email: string
    password: string
    name: string
    role: string
  } | null>(null)
  const [copiedReset, setCopiedReset] = useState(false)

  const generateRandomPassword = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%^&*"
    const values = new Uint32Array(16)
    window.crypto.getRandomValues(values)
    let p = ""
    for (let i = 0; i < values.length; i++) {
      p += chars.charAt(values[i] % chars.length)
    }
    return p
  }

  const handleApplyLeave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!startDate || !endDate) {
      setError("Please select valid dates")
      return
    }
    setError("")
    setIsSubmitting(true)

    try {
      const res = await fetch("/api/leave", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leaveType, startDate, endDate, reason }),
      })

      if (res.ok) {
        const newLeave = await res.json()
        setLeaves([newLeave, ...leaves])
        setShowLeaveForm(false)
        setReason("")
        router.refresh()
      } else {
        const err = await res.json()
        setError(err.error || "Failed to submit leave request")
      }
    } catch {
      setError("Network error. Please try again.")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newMemberName.trim() || !newMemberEmail.trim()) {
      setAddMemberError("Name and email are required")
      return
    }
    setAddMemberError("")
    setIsAddingMember(true)
    setCreatedCredentials(null)

    try {
      const res = await fetch("/api/team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newMemberName.trim(),
          email: newMemberEmail.trim(),
          role: newMemberRole,
          password: newMemberPassword.trim() || undefined,
        }),
      })

      const data = await res.json()

      if (res.ok) {
        if (data.member) {
          setMembers(prev => {
            const filtered = prev.filter(m => m.id !== data.member.id)
            return [...filtered, data.member]
          })
        }
        if (data.credentials) {
          setCreatedCredentials(data.credentials)
        }
        router.refresh()
      } else {
        setAddMemberError(data.error || "Failed to add team member")
      }
    } catch {
      setAddMemberError("Network error. Please try again.")
    } finally {
      setIsAddingMember(false)
    }
  }

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!resetModalMember) return
    setIsResettingPassword(true)
    setResetError("")
    setResetSuccessData(null)

    try {
      const res = await fetch(`/api/team/${resetModalMember.id}/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: resetCustomPassword.trim() || undefined }),
      })

      const data = await res.json()

      if (res.ok) {
        setResetSuccessData(data)
      } else {
        setResetError(data.error || "Failed to reset password")
      }
    } catch {
      setResetError("Network error. Please try again.")
    } finally {
      setIsResettingPassword(false)
    }
  }

  const handleApproveLeave = async (leaveId: string, status: "APPROVED" | "REJECTED") => {
    try {
      const res = await fetch(`/api/leave/${leaveId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      })

      if (res.ok) {
        setLeaves(prev => prev.map(l => l.id === leaveId ? { ...l, status } : l))
        router.refresh()
      }
    } catch (err) {
      console.error("Failed to update leave:", err)
    }
  }

  // Attendance user matching
  const myAttendanceToday = attendance.find(
    a => a.user_id === currentUserId || (currentUserSupabaseId && a.user_id === currentUserSupabaseId)
  )
  const isCheckedIn = !!myAttendanceToday?.check_in && !myAttendanceToday?.check_out
  const isCheckedOut = !!myAttendanceToday?.check_out

  const handleToggleCheckIn = async () => {
    try {
      const action = isCheckedIn ? "CHECK_OUT" : "CHECK_IN"
      const res = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      })

      if (res.ok) {
        const record = await res.json()
        setAttendance(prev => {
          const idx = prev.findIndex(
            a => a.user_id === currentUserId || (currentUserSupabaseId && a.user_id === currentUserSupabaseId)
          )
          if (idx >= 0) {
            const upd = [...prev]
            upd[idx] = record
            return upd
          }
          return [...prev, record]
        })
        router.refresh()
      }
    } catch (err) {
      console.error("Attendance toggle error:", err)
    }
  }

  const presentCount = attendance.filter(a => a.status === "PRESENT" && a.check_in && !a.check_out).length
  const pendingLeavesCount = leaves.filter(l => l.status === "PENDING").length

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Team &amp; HR Hub</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Studio roster, daily attendance check-ins, team members, and leave approvals
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Quick Check-in Button */}
          <Button
            onClick={handleToggleCheckIn}
            variant={isCheckedIn ? "destructive" : isCheckedOut ? "secondary" : "default"}
            size="sm"
            disabled={isCheckedOut}
            className="flex items-center gap-2"
          >
            <Clock className="h-4 w-4" />
            {isCheckedOut ? "Checked Out Today" : isCheckedIn ? "Clock Out" : "Clock In (Start Day)"}
          </Button>

          {isManager && (
            <Button
              onClick={() => setShowAddMember(true)}
              variant="outline"
              size="sm"
              className="flex items-center gap-1.5 border-primary/50 text-primary hover:bg-primary/10"
            >
              <UserPlus className="h-4 w-4" />
              Add Team Member
            </Button>
          )}

          <Button
            onClick={() => setShowLeaveForm(!showLeaveForm)}
            variant="outline"
            size="sm"
            className="flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            Apply for Leave
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card className="glass border-border/40">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground font-medium">Total Team Size</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono text-foreground">{members.length}</div>
          </CardContent>
        </Card>

        <Card className="glass border-border/40">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground font-medium">Active in Studio Today</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono text-[hsl(142_71%_45%)]">{presentCount}</div>
          </CardContent>
        </Card>

        <Card className="glass border-border/40">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground font-medium">My Status Today</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-sm font-semibold flex items-center gap-1.5">
              {isCheckedIn ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-[hsl(142_71%_45%)] animate-ping" />
                  <span className="text-[hsl(142_71%_45%)]">Active In Studio</span>
                </>
              ) : isCheckedOut ? (
                <span className="text-muted-foreground">Clocked Out</span>
              ) : (
                <span className="text-amber-400">Not Clocked In</span>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="glass border-border/40">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground font-medium">Pending Leave Requests</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono text-[hsl(38_92%_50%)]">{pendingLeavesCount}</div>
          </CardContent>
        </Card>
      </div>

      {/* Add Team Member Modal */}
      {showAddMember && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in"
          onClick={() => setShowAddMember(false)}
        >
          <div
            className="bg-slate-900 border border-primary/50 shadow-2xl rounded-2xl max-w-xl w-full p-6 space-y-4 text-foreground animate-in zoom-in-95 duration-200"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-border/40">
              <div>
                <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                  <UserPlus className="h-4 w-4 text-primary" /> Add New Team Member
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Register a new designer, PM, engineer, or director in deMONK Studio OS
                </p>
              </div>
              <button
                onClick={() => setShowAddMember(false)}
                className="p-1 rounded-lg hover:bg-slate-800 text-muted-foreground hover:text-foreground"
              >
                <XCircle className="h-4 w-4" />
              </button>
            </div>

            {createdCredentials ? (
              <div className="space-y-4 py-2">
                <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 space-y-3">
                  <div className="flex items-center gap-2 font-bold text-sm">
                    <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                    User Account Authenticated in Supabase!
                  </div>
                  <p className="text-xs text-foreground/80 leading-relaxed">
                    The user has been registered in Supabase Auth and database. Share these credentials with the team member to grant instant access:
                  </p>

                  <div className="bg-slate-950/80 p-3.5 rounded-lg border border-border/50 font-mono text-xs space-y-1.5 text-foreground">
                    <div><span className="text-muted-foreground">Portal URL: </span><span className="text-primary font-semibold">/auth/login</span></div>
                    <div><span className="text-muted-foreground">Name: </span><span className="text-foreground font-semibold">{createdCredentials.name}</span></div>
                    <div><span className="text-muted-foreground">Email: </span><span className="text-foreground font-semibold">{createdCredentials.email}</span></div>
                    <div><span className="text-muted-foreground">Initial Password: </span><span className="text-amber-400 font-bold bg-amber-400/10 px-1.5 py-0.5 rounded">{createdCredentials.password}</span></div>
                    <div><span className="text-muted-foreground">Role: </span><span className="text-foreground font-semibold">{createdCredentials.role}</span></div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-border/30">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const text = `👋 Welcome to deMONK Studio OS!\n\nHere are your studio login credentials:\n• Portal: ${window.location.origin}/auth/login\n• Name: ${createdCredentials.name}\n• Email: ${createdCredentials.email}\n• Password: ${createdCredentials.password}\n• Role: ${createdCredentials.role}\n\nPlease log in and update your password if needed.`
                      navigator.clipboard.writeText(text)
                      setCopiedCredentials(true)
                      setTimeout(() => setCopiedCredentials(false), 2500)
                    }}
                    className="text-xs font-semibold gap-1.5"
                  >
                    {copiedCredentials ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedCredentials ? "Copied to Clipboard!" : "Copy Login Invite"}
                  </Button>

                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      setShowAddMember(false)
                      setCreatedCredentials(null)
                      setNewMemberName("")
                      setNewMemberEmail("")
                      setNewMemberPassword("")
                    }}
                    className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs"
                  >
                    Done
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleAddMember} className="space-y-4">
                {addMemberError && (
                  <div className="p-2.5 text-xs bg-destructive/10 border border-destructive/20 text-destructive rounded-md">
                    {addMemberError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="memberName">Full Name *</Label>
                    <Input
                      id="memberName"
                      placeholder="e.g. Maya Iyer"
                      value={newMemberName}
                      onChange={e => setNewMemberName(e.target.value)}
                      required
                      className="h-9 text-xs"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="memberEmail">Email Address *</Label>
                    <Input
                      id="memberEmail"
                      type="email"
                      placeholder="maya@studiodemonk.com"
                      value={newMemberEmail}
                      onChange={e => setNewMemberEmail(e.target.value)}
                      required
                      className="h-9 text-xs"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="memberRole">Studio Role *</Label>
                    <select
                      id="memberRole"
                      value={newMemberRole}
                      onChange={e => setNewMemberRole(e.target.value)}
                      className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-xs shadow-sm"
                    >
                      <option value="DESIGNER">Designer</option>
                      <option value="ENGINEER">Engineer</option>
                      <option value="PM">Project Manager</option>
                      <option value="DIRECTOR">Director</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="memberPassword">Initial Password (Optional)</Label>
                    <button
                      type="button"
                      onClick={() => setNewMemberPassword(generateRandomPassword())}
                      className="text-[11px] text-primary hover:underline flex items-center gap-1 font-mono"
                    >
                      <RefreshCw className="h-3 w-3" /> Auto-Generate
                    </button>
                  </div>
                  <div className="relative">
                    <Input
                      id="memberPassword"
                      type={showPassword ? "text" : "password"}
                      placeholder="Leave blank to auto-generate a secure password"
                      value={newMemberPassword}
                      onChange={e => setNewMemberPassword(e.target.value)}
                      className="h-9 text-xs pr-10 font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                  <p className="text-[10px] text-muted-foreground">
                    If left blank, Studio OS will automatically generate a secure password and display it for you to share.
                  </p>
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-border/30">
                  <Button type="button" variant="ghost" size="sm" onClick={() => setShowAddMember(false)}>
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={isAddingMember}
                    className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold flex items-center gap-1.5 shadow-md"
                  >
                    {isAddingMember ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <UserPlus className="h-3.5 w-3.5" />}
                    Register &amp; Authenticate
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Leave Request Form Modal */}
      {showLeaveForm && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in"
          onClick={() => setShowLeaveForm(false)}
        >
          <div
            className="bg-slate-900 border border-slate-700 shadow-2xl rounded-2xl max-w-xl w-full p-6 space-y-4 text-foreground animate-in zoom-in-95 duration-200"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-border/40">
              <div>
                <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-primary" /> Submit Leave Request
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Plan your time off in advance to keep studio capacity balanced
                </p>
              </div>
              <button
                onClick={() => setShowLeaveForm(false)}
                className="p-1 rounded-lg hover:bg-slate-800 text-muted-foreground hover:text-foreground"
              >
                <XCircle className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleApplyLeave} className="space-y-4">
              {error && (
                <div className="p-2.5 text-xs bg-destructive/10 border border-destructive/20 text-destructive rounded-md">
                  {error}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="leaveType">Leave Type</Label>
                  <select
                    id="leaveType"
                    value={leaveType}
                    onChange={e => setLeaveType(e.target.value)}
                    className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-xs shadow-sm"
                  >
                    <option value="CASUAL">Casual Leave</option>
                    <option value="SICK">Sick Leave</option>
                    <option value="PLANNED">Planned Vacation</option>
                    <option value="COMP_OFF">Compensatory Off</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="startDate">Start Date</Label>
                  <Input
                    id="startDate"
                    type="date"
                    value={startDate}
                    onChange={e => setStartDate(e.target.value)}
                    className="h-9 text-xs"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="endDate">End Date</Label>
                  <Input
                    id="endDate"
                    type="date"
                    value={endDate}
                    onChange={e => setEndDate(e.target.value)}
                    className="h-9 text-xs"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="reason">Reason (Optional)</Label>
                <Input
                  id="reason"
                  placeholder="e.g., Doctor appointment / Family travel"
                  value={reason}
                  onChange={e => setReason(e.target.value)}
                  className="h-9 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-border/30">
                <Button type="button" variant="ghost" size="sm" onClick={() => setShowLeaveForm(false)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isSubmitting}
                  className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold flex items-center gap-1.5 shadow-md"
                >
                  <Send className="h-3.5 w-3.5" />
                  {isSubmitting ? "Submitting..." : "Submit Request"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Main Tabs */}
      <Tabs defaultValue="roster" className="space-y-4">
        <TabsList className="flex-wrap h-auto gap-1">
          <TabsTrigger value="roster" className="flex items-center gap-1.5 text-xs py-2">
            <Users className="h-4 w-4" />
            Attendance Roster
          </TabsTrigger>
          <TabsTrigger value="heatmap" className="flex items-center gap-1.5 text-xs py-2">
            <Calendar className="h-4 w-4 text-primary" />
            4-Week Resource Heatmap
          </TabsTrigger>
          <TabsTrigger value="skills" className="flex items-center gap-1.5 text-xs py-2">
            <Sparkles className="h-4 w-4 text-amber-400" />
            Skill Matrix &amp; Contractors
          </TabsTrigger>
          <TabsTrigger value="members" className="flex items-center gap-1.5 text-xs py-2">
            <Shield className="h-4 w-4" />
            Team Members ({members.length})
          </TabsTrigger>
          <TabsTrigger value="leaves" className="flex items-center gap-1.5 text-xs py-2">
            <Calendar className="h-4 w-4" />
            Leave Approvals
            {pendingLeavesCount > 0 && (
              <Badge variant="warning" className="ml-1.5 text-[10px] px-1.5 py-0 h-4">
                {pendingLeavesCount}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: Today's Roster */}
        <TabsContent value="roster">
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border/50 bg-muted/20">
                      <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Team Member</th>
                      <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Role</th>
                      <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Status</th>
                      <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Clock In</th>
                      <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Clock Out</th>
                      <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Hours</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/30">
                    {members.map(m => {
                      const rec = attendance.find(
                        a => a.user_id === m.id || (m.supabase_id && a.user_id === m.supabase_id)
                      )
                      const isPresent = rec?.status === "PRESENT" && rec.check_in && !rec.check_out
                      const isFinished = !!rec?.check_out

                      let workedHours = "-"
                      if (rec?.check_in && rec?.check_out) {
                        const diff = (new Date(rec.check_out).getTime() - new Date(rec.check_in).getTime()) / (1000 * 60 * 60)
                        workedHours = `${diff.toFixed(1)}h`
                      } else if (rec?.check_in) {
                        const diff = (new Date().getTime() - new Date(rec.check_in).getTime()) / (1000 * 60 * 60)
                        workedHours = `${diff.toFixed(1)}h (live)`
                      }

                      return (
                        <tr key={m.id} className="hover:bg-muted/10 transition-colors">
                          <td className="px-4 py-3 font-medium flex items-center gap-2.5">
                            <div className="w-7 h-7 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-xs uppercase shrink-0">
                              {m.name.charAt(0)}
                            </div>
                            <div>
                              <span>{m.name}</span>
                              <span className="text-[11px] text-muted-foreground block">{m.email}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs">
                            <Badge variant="secondary" className="text-[10px]">
                              {m.role}
                            </Badge>
                          </td>
                          <td className="px-4 py-3">
                            <Badge
                              variant={isPresent ? "success" : isFinished ? "secondary" : "outline"}
                              className="text-[10px]"
                            >
                              {isPresent ? "Present (Active)" : isFinished ? "Completed Day" : "Not Clocked In"}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                            {rec?.check_in ? new Date(rec.check_in).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "-"}
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                            {rec?.check_out ? new Date(rec.check_out).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "-"}
                          </td>
                          <td className="px-4 py-3 font-mono text-xs font-semibold text-foreground">
                            {workedHours}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 2: All Team Members */}
        <TabsContent value="members">
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border/50 bg-muted/20">
                      <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Member</th>
                      <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Role</th>
                      <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Email</th>
                      <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Access Level</th>
                      <th className="text-right px-4 py-2.5 font-medium text-muted-foreground">Profile &amp; Skills</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/30">
                    {members.map(m => (
                      <tr key={m.id} className="hover:bg-muted/10 transition-colors">
                        <td className="px-4 py-3 font-medium flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-xs uppercase shrink-0">
                            {m.name.charAt(0)}
                          </div>
                          <Link href={`/dashboard/team/${m.id}`} className="font-semibold text-foreground hover:text-primary hover:underline transition-colors">
                            {m.name}
                          </Link>
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <Badge variant={m.role === "DIRECTOR" ? "default" : "secondary"} className="text-[10px]">
                            {m.role}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                          {m.email}
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          {m.role === "DIRECTOR" ? "Full Studio Control" : m.role === "PM" ? "Project & Invoicing Manager" : "Designer & Execution"}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {role === "DIRECTOR" && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setResetModalMember(m)
                                  setResetCustomPassword(generateRandomPassword())
                                  setResetSuccessData(null)
                                  setResetError("")
                                }}
                                className="h-7 text-[10px] font-semibold hover:border-amber-500 hover:text-amber-400"
                              >
                                <Key className="h-3 w-3 mr-1 text-amber-400" /> Reset Password
                              </Button>
                            )}
                            <Link href={`/dashboard/team/${m.id}`}>
                              <Button size="sm" variant="outline" className="h-7 text-[10px] font-semibold hover:border-primary">
                                <Sparkles className="h-3 w-3 mr-1 text-primary" /> Profile &amp; Skills
                              </Button>
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 3: Leaves */}
        <TabsContent value="leaves">
          <Card>
            <CardContent className="p-0">
              {leaves.length === 0 ? (
                <div className="py-12 text-center text-sm text-muted-foreground">
                  No leave requests recorded yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border/50 bg-muted/20">
                        <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Applicant</th>
                        <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Type</th>
                        <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Duration</th>
                        <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Reason</th>
                        <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Status</th>
                        {isManager && (
                          <th className="text-right px-4 py-2.5 font-medium text-muted-foreground">Actions</th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/30">
                      {leaves.map(l => {
                        const applicant = members.find(
                          m => m.id === l.user_id || (m.supabase_id && m.supabase_id === l.user_id)
                        )

                        return (
                          <tr key={l.id} className="hover:bg-muted/10 transition-colors">
                            <td className="px-4 py-3 font-medium text-xs">
                              {applicant?.name || "Team Member"}
                            </td>
                            <td className="px-4 py-3 text-xs">
                              <Badge variant="secondary" className="text-[10px]">
                                {l.leave_type}
                              </Badge>
                            </td>
                            <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                              {l.start_date} → {l.end_date}
                            </td>
                            <td className="px-4 py-3 text-xs text-muted-foreground max-w-xs truncate">
                              {l.reason || "-"}
                            </td>
                            <td className="px-4 py-3">
                              <Badge
                                variant={
                                  l.status === "APPROVED"
                                    ? "success"
                                    : l.status === "REJECTED"
                                    ? "destructive"
                                    : "warning"
                                }
                                className="text-[10px]"
                              >
                                {l.status}
                              </Badge>
                            </td>
                            {isManager && (
                              <td className="px-4 py-3 text-right">
                                {l.status === "PENDING" && (
                                  <div className="flex items-center justify-end gap-1.5">
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      onClick={() => handleApproveLeave(l.id, "APPROVED")}
                                      className="h-7 px-2 text-xs text-emerald-400 hover:text-emerald-300"
                                    >
                                      <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Approve
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      onClick={() => handleApproveLeave(l.id, "REJECTED")}
                                      className="h-7 px-2 text-xs text-destructive hover:text-destructive/80"
                                    >
                                      <XCircle className="h-3.5 w-3.5 mr-1" /> Reject
                                    </Button>
                                  </div>
                                )}
                              </td>
                            )}
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 4: 4-Week Resource Heatmap */}
        <TabsContent value="heatmap" className="mt-0">
          <ResourceHeatmapView members={members} projects={projects} tasks={tasks} />
        </TabsContent>

        {/* TAB 5: Skill Matrix & Contractor Booking */}
        <TabsContent value="skills" className="mt-0">
          <SkillMatrixView members={members} projects={projects} />
        </TabsContent>
      </Tabs>

      {/* Director Password Reset Modal */}
      {resetModalMember && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in"
          onClick={() => setResetModalMember(null)}
        >
          <div
            className="bg-slate-900 border border-amber-500/50 shadow-2xl rounded-2xl max-w-lg w-full p-6 space-y-4 text-foreground animate-in zoom-in-95 duration-200"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-border/40">
              <div>
                <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                  <Key className="h-4 w-4 text-amber-400" /> Reset Password — {resetModalMember.name}
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Update login password in Supabase Auth for {resetModalMember.email}
                </p>
              </div>
              <button
                onClick={() => setResetModalMember(null)}
                className="p-1 rounded-lg hover:bg-slate-800 text-muted-foreground hover:text-foreground"
              >
                <XCircle className="h-4 w-4" />
              </button>
            </div>

            {resetSuccessData ? (
              <div className="space-y-4 py-2">
                <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 space-y-3">
                  <div className="flex items-center gap-2 font-bold text-sm">
                    <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                    Password Updated in Supabase!
                  </div>
                  <p className="text-xs text-foreground/80 leading-relaxed">
                    The new password is now active in Supabase Auth. Share it with {resetSuccessData.name}:
                  </p>

                  <div className="bg-slate-950/80 p-3.5 rounded-lg border border-border/50 font-mono text-xs space-y-1.5 text-foreground">
                    <div><span className="text-muted-foreground">Portal URL: </span><span className="text-primary font-semibold">/auth/login</span></div>
                    <div><span className="text-muted-foreground">Email: </span><span className="text-foreground font-semibold">{resetSuccessData.email}</span></div>
                    <div><span className="text-muted-foreground">New Password: </span><span className="text-amber-400 font-bold bg-amber-400/10 px-1.5 py-0.5 rounded">{resetSuccessData.password}</span></div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-border/30">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const text = `🔐 Your deMONK Studio OS password has been updated:\n\n• Portal: ${window.location.origin}/auth/login\n• Email: ${resetSuccessData.email}\n• New Password: ${resetSuccessData.password}\n\nPlease log in to access your projects.`
                      navigator.clipboard.writeText(text)
                      setCopiedReset(true)
                      setTimeout(() => setCopiedReset(false), 2500)
                    }}
                    className="text-xs font-semibold gap-1.5"
                  >
                    {copiedReset ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedReset ? "Copied to Clipboard!" : "Copy Updated Password"}
                  </Button>

                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      setResetModalMember(null)
                      setResetSuccessData(null)
                      setResetCustomPassword("")
                    }}
                    className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs"
                  >
                    Done
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
                {resetError && (
                  <div className="p-2.5 text-xs bg-destructive/10 border border-destructive/20 text-destructive rounded-md">
                    {resetError}
                  </div>
                )}

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="resetPasswordInput">New Password</Label>
                    <button
                      type="button"
                      onClick={() => setResetCustomPassword(generateRandomPassword())}
                      className="text-[11px] text-primary hover:underline flex items-center gap-1 font-mono"
                    >
                      <RefreshCw className="h-3 w-3" /> Auto-Generate
                    </button>
                  </div>
                  <Input
                    id="resetPasswordInput"
                    placeholder="Enter new password or click auto-generate"
                    value={resetCustomPassword}
                    onChange={e => setResetCustomPassword(e.target.value)}
                    required
                    minLength={12}
                    className="h-9 text-xs font-mono"
                  />
                  <p className="text-[10px] text-muted-foreground">
                    Minimum 12 characters. Password will be immediately updated in Supabase Auth.
                  </p>
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-border/30">
                  <Button type="button" variant="ghost" size="sm" onClick={() => setResetModalMember(null)}>
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={isResettingPassword}
                    className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold flex items-center gap-1.5 shadow-md"
                  >
                    {isResettingPassword ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Key className="h-3.5 w-3.5" />}
                    Update Password in Supabase
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
