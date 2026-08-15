export interface WeekAllocation {
  weekLabel: string // e.g. "Week 1 (Aug 18 - 24)"
  allocatedHours: number
  capacityHours: number // 40
  utilizationPct: number
  projects: Array<{
    projectName: string
    hours: number
    role: string
  }>
}

export interface MemberSkillRating {
  skillId: string
  skillName: string
  category: "DIGITAL_UIUX" | "BRAND_IDENTITY" | "INDUSTRIAL_CAD" | "DEV_TECH"
  rating: number // 1 to 5
  verifiedProjectsCount: number
}

export interface TeamMemberDetailedProfile {
  id: string
  name: string
  role: string
  email: string
  phone?: string
  location?: string
  bio?: string
  avatarUrl?: string
  department: "DIGITAL" | "BRAND" | "HARDWARE" | "LEADERSHIP"
  employmentType: "FULL_TIME" | "CONTRACTOR" | "INTERN"
  hourlyRateINR: number
  hourlyRateUSD: number
  weeklyCapacityHours: number
  joinedDate: string
  skills: MemberSkillRating[]
  weeklyAllocations: WeekAllocation[]
  activeTask?: {
    taskName: string
    projectName: string
    isTimerRunning: boolean
    timerSeconds: number
  }
}

export interface SkillCategory {
  category: "DIGITAL_UIUX" | "BRAND_IDENTITY" | "INDUSTRIAL_CAD" | "DEV_TECH"
  label: string
  skills: Array<{
    id: string
    name: string
    description: string
  }>
}

export interface ContractorProfile {
  id: string
  name: string
  title: string
  location: string
  hourlyRateINR: number
  hourlyRateUSD: number
  skills: string[]
  availability: "AVAILABLE_NOW" | "BOOKED" | "PART_TIME"
  rating: number // e.g. 4.9
  completedProjectsCount: number
  portfolioUrl: string
  email: string
  bookedProjectId?: string
}

export type TeamMemberResource = TeamMemberDetailedProfile

export const DEFAULT_TEAM_PROFILES: TeamMemberDetailedProfile[] = [
  {
    id: "abe55fcd-5351-4ec6-b528-41c8ba192c0c",
    name: "Pratik Jagtap",
    role: "Studio Director & Principal Designer",
    email: "pratik.2093@gmail.com",
    phone: "+91 98230 11223",
    location: "Pune / Mumbai, IN",
    bio: "Principal design director leading creative direction across digital product, brand identity, and physical hardware experiences. 12+ years design craft.",
    department: "LEADERSHIP",
    employmentType: "FULL_TIME",
    hourlyRateINR: 3500,
    hourlyRateUSD: 45,
    weeklyCapacityHours: 40,
    joinedDate: "2022-01-10",
    skills: [
      { skillId: "sk-05", skillName: "Strategic Brand Positioning", category: "BRAND_IDENTITY", rating: 5, verifiedProjectsCount: 28 },
      { skillId: "sk-01", skillName: "Figma Design Systems & Tokens", category: "DIGITAL_UIUX", rating: 5, verifiedProjectsCount: 34 },
      { skillId: "sk-06", skillName: "Vector Monogram & Logo Craft", category: "BRAND_IDENTITY", rating: 5, verifiedProjectsCount: 22 },
      { skillId: "sk-10", skillName: "CMF Material & Finish Specification", category: "INDUSTRIAL_CAD", rating: 4, verifiedProjectsCount: 12 },
      { skillId: "sk-02", skillName: "Complex Web & SaaS Architecture", category: "DIGITAL_UIUX", rating: 5, verifiedProjectsCount: 26 },
    ],
    weeklyAllocations: [
      {
        weekLabel: "Week 1 (Aug 18 - 24)",
        allocatedHours: 36,
        capacityHours: 40,
        utilizationPct: 90,
        projects: [
          { projectName: "Aether Pro Drone Enclosure & CAD System", hours: 20, role: "Design Direction" },
          { projectName: "Studio Delivery Governance", hours: 16, role: "Principal Review" },
        ],
      },
      {
        weekLabel: "Week 2 (Aug 25 - 31)",
        allocatedHours: 32,
        capacityHours: 40,
        utilizationPct: 80,
        projects: [
          { projectName: "Aether Pro Drone Enclosure & CAD System", hours: 18, role: "Tooling Handoff" },
          { projectName: "New BD Client Scoping", hours: 14, role: "Direction" },
        ],
      },
      {
        weekLabel: "Week 3 (Sep 01 - 07)",
        allocatedHours: 35,
        capacityHours: 40,
        utilizationPct: 87.5,
        projects: [
          { projectName: "Aether Pro Drone Enclosure & CAD System", hours: 20, role: "Final SLA Sign-off" },
          { projectName: "Studio Financials Review", hours: 15, role: "Leadership" },
        ],
      },
      {
        weekLabel: "Week 4 (Sep 08 - 14)",
        allocatedHours: 28,
        capacityHours: 40,
        utilizationPct: 70,
        projects: [
          { projectName: "Studio Vault Governance", hours: 20, role: "Design Systems" },
          { projectName: "Quarterly Studio Planning", hours: 8, role: "Direction" },
        ],
      },
    ],
    activeTask: {
      taskName: "Hardware Architecture Brief & SLA Tolerance Review",
      projectName: "Aether Pro Drone Enclosure & CAD System",
      isTimerRunning: true,
      timerSeconds: 3600,
    },
  },
]

export const DEFAULT_TEAM_RESOURCES = DEFAULT_TEAM_PROFILES

export const DEFAULT_SKILL_TAXONOMY: SkillCategory[] = [
  {
    category: "DIGITAL_UIUX",
    label: "Digital Product & UI/UX",
    skills: [
      { id: "sk-01", name: "Figma Design Systems & Tokens", description: "Variables, component architecture, auto-layout, token sync" },
      { id: "sk-02", name: "Complex Web & SaaS Architecture", description: "Data density, multi-tenant navigation, user journey mapping" },
      { id: "sk-03", name: "Mobile App (iOS / Android) UI", description: "Native HIG, Material 3, micro-interactions, gesture UX" },
      { id: "sk-04", name: "Interactive Prototyping (ProtoPie/Framer)", description: "High-fidelity motion curves, logic states, scroll triggers" },
    ],
  },
  {
    category: "BRAND_IDENTITY",
    label: "Brand Identity & Visual Positioning",
    skills: [
      { id: "sk-05", name: "Strategic Brand Positioning", description: "Competitor whitespace, brand archetypes, value propositions" },
      { id: "sk-06", name: "Vector Monogram & Logo Craft", description: "Geometry construction, golden ratio grids, responsive marks" },
      { id: "sk-07", name: "Custom Typography & Lettering", description: "Type scaling, bespoke kerning, editorial layout hierarchy" },
      { id: "sk-08", name: "Physical Packaging & Unboxing", description: "Dieline drafting, foil stamping specs, sustainable materials" },
    ],
  },
  {
    category: "INDUSTRIAL_CAD",
    label: "Industrial Design & Hardware CMF",
    skills: [
      { id: "sk-09", name: "SolidWorks & Rhino Parametric CAD", description: "Complex class-A surfacing, parting line geometry, internal ribs" },
      { id: "sk-10", name: "CMF Material & Finish Specification", description: "Pantone/RAL mapping, sandblasting grit, anodization specs" },
      { id: "sk-11", name: "DFM (Design for Manufacturing) Analysis", description: "Draft angles, wall thickness, sink mark reduction, tooling gates" },
      { id: "sk-12", name: "SLA / SLS Rapid Prototyping", description: "3D print slicing, snap-fit tolerances, physical assembly checks" },
    ],
  },
  {
    category: "DEV_TECH",
    label: "Creative Technology & Engineering",
    skills: [
      { id: "sk-13", name: "Three.js & WebGL 3D Interactive", description: "Shader programming, 3D product visualizers, 60fps canvas" },
      { id: "sk-14", name: "Next.js & Modern React Engineering", description: "Server components, tailwind animations, Supabase integrations" },
    ],
  },
]

export const DEFAULT_CONTRACTORS: ContractorProfile[] = [
  {
    id: "cnt-01",
    name: "Arjun Mehta",
    title: "Senior Three.js / WebGL Creative Developer",
    location: "Bengaluru, IN (Remote)",
    hourlyRateINR: 2800,
    hourlyRateUSD: 35,
    skills: ["Three.js & WebGL 3D Interactive", "Next.js & Modern React Engineering", "Interactive Prototyping (ProtoPie/Framer)"],
    availability: "AVAILABLE_NOW",
    rating: 4.9,
    completedProjectsCount: 14,
    portfolioUrl: "https://github.com/arjun-threejs",
    email: "arjun.dev@freelance.network",
  },
  {
    id: "cnt-02",
    name: "Priya Nair",
    title: "Luxury Brand Packaging & Dieline Specialist",
    location: "Mumbai, IN",
    hourlyRateINR: 2200,
    hourlyRateUSD: 28,
    skills: ["Physical Packaging & Unboxing", "Vector Monogram & Logo Craft", "Strategic Brand Positioning"],
    availability: "AVAILABLE_NOW",
    rating: 5.0,
    completedProjectsCount: 22,
    portfolioUrl: "https://behance.net/priya-packaging",
    email: "priya@nairdesign.studio",
  },
  {
    id: "cnt-03",
    name: "David Chen",
    title: "Parametric Hardware CAD & DFM Engineer",
    location: "Taipei, TW (Remote)",
    hourlyRateINR: 4200,
    hourlyRateUSD: 50,
    skills: ["SolidWorks & Rhino Parametric CAD", "DFM (Design for Manufacturing) Analysis", "CMF Material & Finish Specification"],
    availability: "BOOKED",
    rating: 4.85,
    completedProjectsCount: 31,
    portfolioUrl: "https://cadportfolios.com/david-chen",
    email: "david.chen@hardware-freelance.tw",
  },
  {
    id: "cnt-04",
    name: "Elena Rostova",
    title: "Design Tokens & Multi-Brand System Architect",
    location: "Berlin, DE (Remote)",
    hourlyRateINR: 3600,
    hourlyRateUSD: 42,
    skills: ["Figma Design Systems & Tokens", "Complex Web & SaaS Architecture", "Mobile App (iOS / Android) UI"],
    availability: "AVAILABLE_NOW",
    rating: 4.95,
    completedProjectsCount: 19,
    portfolioUrl: "https://figma.com/@elena-systems",
    email: "elena@tokens-architect.eu",
  },
]

// In-Memory reactive state
let memoryProfiles: TeamMemberDetailedProfile[] = [...DEFAULT_TEAM_PROFILES]
let memoryContractors: ContractorProfile[] = [...DEFAULT_CONTRACTORS]

export function reconcileTeamMembers(dbUsers: any[]): TeamMemberDetailedProfile[] {
  if (!dbUsers || dbUsers.length === 0) return memoryProfiles

  // Build reconciled profiles strictly from active DB users
  const reconciled: TeamMemberDetailedProfile[] = []

  dbUsers.forEach(u => {
    const existing = memoryProfiles.find(
      p => p.id === u.id || p.email.toLowerCase() === (u.email || "").toLowerCase() || (u.supabase_id && p.id === u.supabase_id)
    )

    if (existing) {
      existing.name = u.name || existing.name
      existing.role = u.role || existing.role
      existing.email = u.email || existing.email
      existing.id = u.id // ensure matching DB id
      reconciled.push(existing)
    } else {
      const isDirector = u.role === "DIRECTOR"
      const isPM = u.role === "PM"
      const isEngineer = u.role === "ENGINEER"

      const newProf: TeamMemberDetailedProfile = {
        id: u.id,
        name: u.name || "Studio Member",
        role: u.role || "DESIGNER",
        email: u.email || "",
        phone: "+91 98000 11000",
        location: "Mumbai / Bengaluru, IN",
        bio: `Studio ${u.role || "Designer"} contributing to multi-disciplinary client deliverables at deMONK.`,
        department: isDirector ? "LEADERSHIP" : isEngineer ? "HARDWARE" : "DIGITAL",
        employmentType: "FULL_TIME",
        hourlyRateINR: isDirector ? 3500 : isPM ? 2800 : 2000,
        hourlyRateUSD: isDirector ? 45 : isPM ? 35 : 25,
        weeklyCapacityHours: 40,
        joinedDate: u.created_at ? u.created_at.split("T")[0] : "2024-01-01",
        skills: [
          { skillId: "sk-01", skillName: "Figma Design Systems & Tokens", category: "DIGITAL_UIUX", rating: 4, verifiedProjectsCount: 4 },
          { skillId: "sk-02", skillName: "Complex Web & SaaS Architecture", category: "DIGITAL_UIUX", rating: 4, verifiedProjectsCount: 3 },
          { skillId: "sk-05", skillName: "Strategic Brand Positioning", category: "BRAND_IDENTITY", rating: 4, verifiedProjectsCount: 2 },
        ],
        weeklyAllocations: [
          { weekLabel: "Week 1 (Aug 18 - 24)", allocatedHours: 32, capacityHours: 40, utilizationPct: 80, projects: [{ projectName: "Studio Projects", hours: 32, role: "Core Execution" }] },
          { weekLabel: "Week 2 (Aug 25 - 31)", allocatedHours: 30, capacityHours: 40, utilizationPct: 75, projects: [{ projectName: "Studio Projects", hours: 30, role: "Core Execution" }] },
          { weekLabel: "Week 3 (Sep 01 - 07)", allocatedHours: 35, capacityHours: 40, utilizationPct: 87.5, projects: [{ projectName: "Studio Projects", hours: 35, role: "Core Execution" }] },
          { weekLabel: "Week 4 (Sep 08 - 14)", allocatedHours: 25, capacityHours: 40, utilizationPct: 62.5, projects: [{ projectName: "Studio Projects", hours: 25, role: "Core Execution" }] },
        ],
      }
      reconciled.push(newProf)
    }
  })

  memoryProfiles = reconciled
  return memoryProfiles
}

export function getTeamProfiles(): TeamMemberDetailedProfile[] {
  return memoryProfiles
}

export function getTeamResources(): TeamMemberDetailedProfile[] {
  return memoryProfiles
}

export function getMemberProfile(id: string): TeamMemberDetailedProfile | undefined {
  const found = memoryProfiles.find(
    p => p.id === id || p.id.includes(id) || id.includes(p.id) || p.email.toLowerCase() === id.toLowerCase()
  )
  if (found) return found

  return memoryProfiles[0] || DEFAULT_TEAM_PROFILES[0]
}

export function updateMemberProfile(
  id: string,
  updates: Partial<TeamMemberDetailedProfile>
): TeamMemberDetailedProfile | null {
  const idx = memoryProfiles.findIndex(p => p.id === id || p.id.includes(id) || id.includes(p.id))
  if (idx === -1) return null

  memoryProfiles[idx] = {
    ...memoryProfiles[idx],
    ...updates,
    skills: updates.skills || memoryProfiles[idx].skills,
  }
  return memoryProfiles[idx]
}

export function addMemberProfile(profile: Omit<TeamMemberDetailedProfile, "weeklyAllocations">): TeamMemberDetailedProfile {
  const newProfile: TeamMemberDetailedProfile = {
    ...profile,
    weeklyAllocations: [
      { weekLabel: "Week 1 (Aug 18 - 24)", allocatedHours: 0, capacityHours: profile.weeklyCapacityHours || 40, utilizationPct: 0, projects: [] },
      { weekLabel: "Week 2 (Aug 25 - 31)", allocatedHours: 0, capacityHours: profile.weeklyCapacityHours || 40, utilizationPct: 0, projects: [] },
      { weekLabel: "Week 3 (Sep 01 - 07)", allocatedHours: 0, capacityHours: profile.weeklyCapacityHours || 40, utilizationPct: 0, projects: [] },
      { weekLabel: "Week 4 (Sep 08 - 14)", allocatedHours: 0, capacityHours: profile.weeklyCapacityHours || 40, utilizationPct: 0, projects: [] },
    ],
  }
  memoryProfiles = [newProfile, ...memoryProfiles]
  return newProfile
}

export function getContractors(): ContractorProfile[] {
  return memoryContractors
}

export function bookContractor(contractorId: string, projectId: string): ContractorProfile | null {
  const cnt = memoryContractors.find(c => c.id === contractorId)
  if (!cnt) return null
  cnt.availability = "BOOKED"
  cnt.bookedProjectId = projectId
  return cnt
}
