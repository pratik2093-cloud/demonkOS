import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getMemberProfile, DEFAULT_TEAM_PROFILES } from "@/lib/resources_store"
import { MemberProfileDetailClient } from "@/components/team/MemberProfileDetailClient"

type Params = Promise<{ id: string }>

export default async function MemberDetailPage({ params }: { params: Params }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login")

  const { data: userData } = await supabase
    .from("users")
    .select("role, name, id")
    .eq("supabase_id", user.id)
    .single()

  const currentRole = userData?.role ?? "DESIGNER"

  // Fetch or resolve member profile
  let profile = getMemberProfile(id)

  if (!profile) {
    // Try to find in Supabase users table
    const { data: dbUser } = await supabase
      .from("users")
      .select("*")
      .eq("id", id)
      .single()

    if (dbUser) {
      profile = {
        id: dbUser.id,
        name: dbUser.name || "Studio Member",
        role: dbUser.role || "Designer",
        email: dbUser.email || "",
        department: "DIGITAL",
        employmentType: "FULL_TIME",
        hourlyRateINR: 2000,
        hourlyRateUSD: 25,
        weeklyCapacityHours: 40,
        joinedDate: dbUser.created_at?.split("T")[0] || "2024-01-01",
        skills: [
          { skillId: "sk-01", skillName: "Figma Design Systems & Tokens", category: "DIGITAL_UIUX", rating: 4, verifiedProjectsCount: 5 },
          { skillId: "sk-02", skillName: "Complex Web & SaaS Architecture", category: "DIGITAL_UIUX", rating: 4, verifiedProjectsCount: 4 },
        ],
        weeklyAllocations: [
          { weekLabel: "Week 1 (Aug 18 - 24)", allocatedHours: 35, capacityHours: 40, utilizationPct: 87.5, projects: [{ projectName: "Studio Projects", hours: 35, role: "Core Execution" }] },
          { weekLabel: "Week 2 (Aug 25 - 31)", allocatedHours: 35, capacityHours: 40, utilizationPct: 87.5, projects: [{ projectName: "Studio Projects", hours: 35, role: "Core Execution" }] },
          { weekLabel: "Week 3 (Sep 01 - 07)", allocatedHours: 30, capacityHours: 40, utilizationPct: 75, projects: [{ projectName: "Studio Projects", hours: 30, role: "Core Execution" }] },
          { weekLabel: "Week 4 (Sep 08 - 14)", allocatedHours: 25, capacityHours: 40, utilizationPct: 62.5, projects: [{ projectName: "Studio Projects", hours: 25, role: "Core Execution" }] },
        ],
      }
    } else {
      profile = DEFAULT_TEAM_PROFILES[0]
    }
  }

  return (
    <MemberProfileDetailClient
      initialProfile={profile}
      currentRole={currentRole}
    />
  )
}
