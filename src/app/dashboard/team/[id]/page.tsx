import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getMemberProfile, reconcileTeamMembers } from "@/lib/resources_store"
import { MemberProfileDetailClient } from "@/components/team/MemberProfileDetailClient"
import { isSafeToken } from "@/lib/auth"

export const dynamic = "force-dynamic"
export const revalidate = 0

type Params = Promise<{ id: string }>

export default async function MemberDetailPage({ params }: { params: Params }) {
  const { id } = await params
  if (!isSafeToken(id)) redirect("/dashboard/team")

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login")

  let { data: currentUserData } = await supabase
    .from("users")
    .select("role, name, id, supabase_id")
    .eq("supabase_id", user.id)
    .maybeSingle()

  if (!currentUserData) {
    const res = await supabase.from("users").select("role, name, id, supabase_id").eq("id", user.id).maybeSingle()
    currentUserData = res.data
  }

  let { data: dbUser } = await supabase.from("users").select("*").eq("id", id).maybeSingle()
  if (!dbUser) {
    const res = await supabase.from("users").select("*").eq("supabase_id", id).maybeSingle()
    dbUser = res.data
  }

  const [
    { data: allUsers },
    { data: userTasks },
    { data: userTimelogs },
  ] = await Promise.all([
    supabase.from("users").select("id, name, role, email, avatar_url, supabase_id, created_at"),
    supabase.from("tasks").select("id, name, status, estimated_hours, actual_hours, project_id, projects(name), project_stages(stage_name)"),
    supabase.from("timelogs").select("id, hours_logged, description, created_at, tasks(name), projects(name)").order("created_at", { ascending: false }).limit(10),
  ])

  const currentRole = currentUserData?.role ?? "DESIGNER"

  if (allUsers) {
    reconcileTeamMembers(allUsers)
  }

  // Fetch or resolve member profile
  let profile = getMemberProfile(id)

  if (dbUser) {
    const isDirector = dbUser.role === "DIRECTOR"
    const isPM = dbUser.role === "PM"
    const isEngineer = dbUser.role === "ENGINEER"

    // Filter tasks assigned to this user
    const assignedTasks = (userTasks || []).filter(
      (t: any) => t.assigned_to === dbUser.id || t.assigned_to === dbUser.name || t.assigned_to === dbUser.email
    )

    const totalAssignedHours = assignedTasks.reduce((s: number, t: any) => s + Number(t.estimated_hours || 0), 0)

    profile = {
      ...profile,
      id: dbUser.id,
      name: dbUser.name || profile?.name || "Studio Member",
      role: dbUser.role || profile?.role || "Designer",
      email: dbUser.email || profile?.email || "",
      department: isDirector ? "LEADERSHIP" : isEngineer ? "HARDWARE" : "DIGITAL",
      employmentType: "FULL_TIME",
      hourlyRateINR: profile?.hourlyRateINR || (isDirector ? 3500 : isPM ? 2800 : 2000),
      hourlyRateUSD: profile?.hourlyRateUSD || (isDirector ? 45 : isPM ? 35 : 25),
      weeklyCapacityHours: profile?.weeklyCapacityHours || 40,
      joinedDate: dbUser.created_at?.split("T")[0] || profile?.joinedDate || "2024-01-01",
      primaryCapability: profile?.primaryCapability || (isEngineer ? "Product Design" : "Digital Design"),
      secondaryCapability: profile?.secondaryCapability || "Brand Design",
      specialisation: profile?.specialisation || (isEngineer ? "3D Modeling & DFM" : "Interaction Design & Tokens"),
      monkStrength: profile?.monkStrength || "Nonconformist Design",
      supportingCapabilities: profile?.supportingCapabilities || ["Wireframing & Prototyping", "UX Research & Strategy"],
      skills: profile?.skills || [
        { skillId: "dd-05", skillName: "Interaction Design", pillar: "DIGITAL_DESIGN", level: 4, levelTag: "L4", levelName: "Lead", verifiedProjectsCount: 4 },
        { skillId: "dd-08", skillName: "Visual Design Systems", pillar: "DIGITAL_DESIGN", level: 4, levelTag: "L4", levelName: "Lead", verifiedProjectsCount: 3 },
      ],
      weeklyAllocations: profile?.weeklyAllocations || [
        { weekLabel: "Week 1 (Aug 18 - 24)", allocatedHours: Math.min(totalAssignedHours || 32, 44), capacityHours: 40, utilizationPct: Math.round(((totalAssignedHours || 32) / 40) * 100), projects: [{ projectName: "Studio Deliverables", hours: totalAssignedHours || 32, role: "Execution" }] },
        { weekLabel: "Week 2 (Aug 25 - 31)", allocatedHours: 30, capacityHours: 40, utilizationPct: 75, projects: [{ projectName: "Studio Deliverables", hours: 30, role: "Execution" }] },
        { weekLabel: "Week 3 (Sep 01 - 07)", allocatedHours: 35, capacityHours: 40, utilizationPct: 87.5, projects: [{ projectName: "Studio Deliverables", hours: 35, role: "Execution" }] },
        { weekLabel: "Week 4 (Sep 08 - 14)", allocatedHours: 25, capacityHours: 40, utilizationPct: 62.5, projects: [{ projectName: "Studio Deliverables", hours: 25, role: "Execution" }] },
      ],
    }
  }

  if (!profile) {
    profile = getMemberProfile("usr-dir-01")!
  }

  return (
    <MemberProfileDetailClient
      initialProfile={profile}
      currentRole={currentRole}
      timelogs={userTimelogs ?? []}
    />
  )
}
