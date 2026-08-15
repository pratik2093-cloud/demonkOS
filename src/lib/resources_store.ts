export type DesignPillar = "PRODUCT_DESIGN" | "DIGITAL_DESIGN" | "BRAND_DESIGN"

export type MonkStage = "MINDFUL_DISCOVERY" | "ORGANIZED_DEFINITION" | "NONCONFORMIST_DESIGN" | "KARMA_DELIVERY"

export type OwnershipLevel = 1 | 2 | 3 | 4 | 5

export interface OwnershipLevelSpec {
  level: OwnershipLevel
  tag: "L1" | "L2" | "L3" | "L4" | "L5"
  name: "Support" | "Execute" | "Own" | "Lead" | "Define"
  description: string
  verb: string
}

export const OWNERSHIP_LEVELS: OwnershipLevelSpec[] = [
  { level: 1, tag: "L1", name: "Support", verb: "Contribute with direction", description: "Can contribute to the activity with direction and guidance." },
  { level: 2, tag: "L2", name: "Execute", verb: "Independently execute", description: "Can independently execute defined activities within standard parameters." },
  { level: 3, tag: "L3", name: "Own", verb: "Own project competency", description: "Can own a complete competency within a project from end to end." },
  { level: 4, tag: "L4", name: "Lead", verb: "Lead & solve ambiguity", description: "Can lead the competency, solve ambiguity, and guide other designers." },
  { level: 5, tag: "L5", name: "Define", verb: "Establish studio capability", description: "Can establish the studio's approach, standards, and global capability." },
]

export interface DesignCapabilityItem {
  id: string
  name: string
  pillar: DesignPillar
  description: string
  underlyingSkills: string[]
}

export interface MonkProcessStage {
  id: MonkStage
  code: "M" | "O" | "N" | "K"
  title: string
  name: string
  subtitle: string
  description: string
  competencies: string[]
  pillarExamples: {
    product: string
    digital: string
    brand: string
  }
}

export interface MemberCompetencyItem {
  skillId: string
  skillName: string
  pillar: DesignPillar
  level: OwnershipLevel
  levelTag: "L1" | "L2" | "L3" | "L4" | "L5"
  levelName: "Support" | "Execute" | "Own" | "Lead" | "Define"
  verifiedProjectsCount: number
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. THE 3 PRIMARY DESIGN CAPABILITIES (OFFICIAL deMONK TAXONOMY)
// ─────────────────────────────────────────────────────────────────────────────

export const PRODUCT_DESIGN_CAPABILITIES: DesignCapabilityItem[] = [
  {
    id: "pd-01",
    name: "Product Concept",
    pillar: "PRODUCT_DESIGN",
    description: "Ability to translate user, market, and business requirements into viable physical product concepts.",
    underlyingSkills: ["Concept exploration", "Feature mapping", "Ergonomic sketches", "Product narratives", "Value proposition"],
  },
  {
    id: "pd-02",
    name: "3D Modeling & Visualization",
    pillar: "PRODUCT_DESIGN",
    description: "Creation of precise 3D surface models, parametric enclosures, and photorealistic CGI visuals.",
    underlyingSkills: ["SolidWorks parametric", "Rhino class-A surfacing", "KeyShot photorealism", "Parting line splitting", "Internal rib geometry"],
  },
  {
    id: "pd-03",
    name: "Prototyping & Testing",
    pillar: "PRODUCT_DESIGN",
    description: "Rapid physical validation through 3D printing, CNC machining, and mechanical functional testing.",
    underlyingSkills: ["SLA / SLS 3D printing", "Snap-fit tolerance validation", "Caliper inspection", "Drop & stress testing", "Physical mockups"],
  },
  {
    id: "pd-04",
    name: "Design for Manufacturability",
    pillar: "PRODUCT_DESIGN",
    description: "Optimizing product geometry for tooling, injection molding, sheet metal, and mass assembly.",
    underlyingSkills: ["Draft angle analysis", "Wall thickness consistency", "Tooling gate locations", "Sink mark prevention", "Vendor tooling sign-off"],
  },
  {
    id: "pd-05",
    name: "Market Research & Trend Analysis",
    pillar: "PRODUCT_DESIGN",
    description: "Benchmarking competitive landscape, user macro-trends, and hardware form factor evolution.",
    underlyingSkills: ["Hardware benchmarking", "User ethnography", "Macro aesthetic trends", "Whitespace discovery", "BOM cost modeling"],
  },
  {
    id: "pd-06",
    name: "Color, Material & Finish Design",
    pillar: "PRODUCT_DESIGN",
    description: "Defining tactile materials, surface textures, Pantone/RAL colors, and premium anodization specs.",
    underlyingSkills: ["Pantone/RAL specification", "Sandblasting grit specs", "Anodization & electroplating", "Tactile texture swatches", "Supplier CMF books"],
  },
  {
    id: "pd-07",
    name: "Ergonomics & Human Factors",
    pillar: "PRODUCT_DESIGN",
    description: "Designing for human biomechanics, grip comfort, anthropometric percentiles, and intuitive physical use.",
    underlyingSkills: ["Anthropometric data percentiles", "Center of gravity balance", "Grip ergonomics", "Tactile button feedback", "Hand reach mapping"],
  },
  {
    id: "pd-08",
    name: "Material Selection & Analysis",
    pillar: "PRODUCT_DESIGN",
    description: "Evaluating thermal, structural, environmental, and cost properties of polymers, metals, and composites.",
    underlyingSkills: ["Polymer grades (ABS/PC/POM)", "Aluminium alloys (6061/7075)", "Carbon fiber composites", "Thermal dissipation", "Structural tensile stress"],
  },
  {
    id: "pd-09",
    name: "Sustainability in Design",
    pillar: "PRODUCT_DESIGN",
    description: "Designing for disassembly, post-consumer recycled materials, circular lifecycle, and low carbon footprint.",
    underlyingSkills: ["Design for disassembly (DfD)", "PCR recycled plastics", "Mono-material packaging", "Lifecycle analysis", "Eco-compliance (RoHS/WEEE)"],
  },
  {
    id: "pd-10",
    name: "Manufacturing Support & Consultation",
    pillar: "PRODUCT_DESIGN",
    description: "Bridging studio intent with factory production lines, tooling vendors, and QC inspections.",
    underlyingSkills: ["Tooling vendor reviews", "First article inspection (FAI)", "Assembly line SOPs", "BOM generation", "Tolerance stack-up (GD&T)"],
  },
  {
    id: "pd-11",
    name: "Innovation Technology",
    pillar: "PRODUCT_DESIGN",
    description: "Integrating cutting-edge smart electronics, IoT sensors, robotics, and emerging hardware tech.",
    underlyingSkills: ["PCB packaging & fitment", "Antenna RF clearance", "Sensor integration", "Optics & light piping", "Thermal airflow channels"],
  },
]

export const DIGITAL_DESIGN_CAPABILITIES: DesignCapabilityItem[] = [
  {
    id: "dd-01",
    name: "UX Research & Strategy",
    pillar: "DIGITAL_DESIGN",
    description: "Uncovering qualitative and quantitative user insights to inform digital product architecture.",
    underlyingSkills: ["User interviews", "Journey mapping", "Card sorting", "Jobs-to-be-done (JTBD)", "Heuristic evaluations"],
  },
  {
    id: "dd-02",
    name: "Wireframing & Prototyping",
    pillar: "DIGITAL_DESIGN",
    description: "Low-to-high fidelity schematic layout and interactive prototype assembly.",
    underlyingSkills: ["Information architecture", "Low-fi wireframes", "Clickable prototyping", "Screen hierarchy", "Responsive layout grids"],
  },
  {
    id: "dd-03",
    name: "Usability Testing",
    pillar: "DIGITAL_DESIGN",
    description: "Planning, executing, and synthesizing user testing sessions to validate UX hypotheses.",
    underlyingSkills: ["Test script creation", "Moderated testing", "Task success rate", "SUS scoring", "Actionable synthesis"],
  },
  {
    id: "dd-04",
    name: "Responsive Design",
    pillar: "DIGITAL_DESIGN",
    description: "Architecting fluid multi-device experiences across mobile, tablet, desktop, and ultra-wide.",
    underlyingSkills: ["Fluid layout grids", "Breakpoint strategy", "Touch vs cursor paradigms", "Density adaptation", "Dynamic typography scaling"],
  },
  {
    id: "dd-05",
    name: "Interaction Design",
    pillar: "DIGITAL_DESIGN",
    description: "Defining motion behaviors, user feedback, micro-interactions, and state transitions.",
    underlyingSkills: ["User flows", "Interaction patterns", "Navigation", "States", "Feedback", "Micro-interactions", "Prototyping", "Behaviour modelling"],
  },
  {
    id: "dd-06",
    name: "User Flow Optimization",
    pillar: "DIGITAL_DESIGN",
    description: "Streamlining critical paths, reducing friction, and optimizing conversion & onboarding funnels.",
    underlyingSkills: ["Friction audit", "Click-depth reduction", "Onboarding optimization", "Edge-case handling", "Drop-off analysis"],
  },
  {
    id: "dd-07",
    name: "Accessibility Design",
    pillar: "DIGITAL_DESIGN",
    description: "Ensuring WCAG 2.1 AAA compliance, screen reader support, color contrast, and keyboard navigation.",
    underlyingSkills: ["Color contrast ratios", "Keyboard focus order", "ARIA landmarks", "Screen reader semantics", "Cognitive accessibility"],
  },
  {
    id: "dd-08",
    name: "Visual Design Systems",
    pillar: "DIGITAL_DESIGN",
    description: "Architecting scalable token systems, atomized components, Figma variables, and UI kits.",
    underlyingSkills: ["Design token architecture", "Figma component variants", "Auto-layout master specs", "Typography scales", "Elevation & shadow tokens"],
  },
  {
    id: "dd-09",
    name: "Mobile App UI/UX Design",
    pillar: "DIGITAL_DESIGN",
    description: "Crafting native iOS (HIG) and Android (Material 3) touch applications.",
    underlyingSkills: ["Apple Human Interface Guidelines", "Material You (M3)", "Bottom-sheet UX", "Haptic feedback", "Mobile gesture design"],
  },
  {
    id: "dd-10",
    name: "Design for Emerging Technologies",
    pillar: "DIGITAL_DESIGN",
    description: "Designing for AI agents, spatial computing (VisionOS), voice UI, and canvas experiences.",
    underlyingSkills: ["AI copilot chat UX", "Prompt generation patterns", "Spatial canvas UI", "Three.js / WebGL widgets", "Dynamic generative components"],
  },
  {
    id: "dd-11",
    name: "App & Web Analytics",
    pillar: "DIGITAL_DESIGN",
    description: "Instrumenting telemetry, event tagging, and interpreting funnel metrics.",
    underlyingSkills: ["Event taxonomy", "Mixpanel / PostHog tracking", "Cohort retention analysis", "Heatmap analysis", "Conversion funnels"],
  },
  {
    id: "dd-12",
    name: "Integration",
    pillar: "DIGITAL_DESIGN",
    description: "Collaborating seamlessly with frontend engineering to ensure pixel-perfect fidelity.",
    underlyingSkills: ["Developer handoff specs", "Tailwind CSS mappings", "Storybook validation", "Component props parity", "QA bug triage"],
  },
  {
    id: "dd-13",
    name: "SEO Optimisation",
    pillar: "DIGITAL_DESIGN",
    description: "Structuring semantic HTML, metadata, Core Web Vitals, and indexing hierarchy.",
    underlyingSkills: ["Semantic heading hierarchy", "OpenGraph / Meta tags", "Schema.org structured data", "Core Web Vitals (LCP/INP)", "Sitemap architecture"],
  },
]

export const BRAND_DESIGN_CAPABILITIES: DesignCapabilityItem[] = [
  { id: "bd-01", name: "Brand Story", pillar: "BRAND_DESIGN", description: "Crafting the core origin narrative, mission, vision, and emotional resonance of the brand.", underlyingSkills: ["Origin story drafting", "Mission & vision framing", "Core values articulation", "Founder narrative", "Brand manifesto"] },
  { id: "bd-02", name: "User Understanding", pillar: "BRAND_DESIGN", description: "Deeply empathizing with target consumer archetypes, cultural motivations, and lifestyle behaviors.", underlyingSkills: ["Audience personas", "Lifestyle ethnographic mapping", "Cultural insights", "Psychographic drivers", "Brand affinity maps"] },
  { id: "bd-03", name: "Market Research", pillar: "BRAND_DESIGN", description: "Analyzing competitor positioning, cultural semiotics, category conventions, and whitespace opportunities.", underlyingSkills: ["Competitor quadrant mapping", "Visual semiotics audit", "Category convention analysis", "Pricing tier benchmarking", "Whitespace matrix"] },
  { id: "bd-04", name: "Packaging Design", pillar: "BRAND_DESIGN", description: "Designing physical packaging, structural boxes, unboxing rituals, dielines, and retail shelf presence.", underlyingSkills: ["Structural box engineering", "Dieline drafting", "Foil & emboss specs", "Shelf impact analysis", "Unboxing choreography"] },
  { id: "bd-05", name: "Brand Positioning", pillar: "BRAND_DESIGN", description: "Establishing distinct category differentiation, core value pillars, and defensible market stance.", underlyingSkills: ["Positioning statement", "Value pillar definition", "Brand promise", "Strategic whitespace", "Category disruption framework"] },
  { id: "bd-06", name: "Brand Personality", pillar: "BRAND_DESIGN", description: "Defining tone, voice, brand archetypes (e.g. Creator, Rebel, Sage), and emotional character.", underlyingSkills: ["Brand archetypes", "Voice & tone spectrum", "Emotional attributes", "Personality traits", "Do / Don't communication rules"] },
  { id: "bd-07", name: "Brand Nomenclature", pillar: "BRAND_DESIGN", description: "Developing proprietary product, feature, and category naming architectures and taxonomies.", underlyingSkills: ["Masterbrand taxonomy", "Sub-brand naming systems", "Product tier naming", "Linguistic & phonetic vetting", "Trademark clearance check"] },
  { id: "bd-08", name: "Verbal Identity", pillar: "BRAND_DESIGN", description: "Establishing messaging frameworks, taglines, headline formulas, and editorial writing guides.", underlyingSkills: ["Taglines & hooks", "Elevator pitches", "Messaging matrix", "Editorial copy guide", "Audience-tailored messaging"] },
  { id: "bd-09", name: "Brand Logo", pillar: "BRAND_DESIGN", description: "Designing golden-ratio vector logomarks, monograms, wordmarks, and responsive brand symbols.", underlyingSkills: ["Vector mark construction", "Golden ratio geometry", "Monogram & lettermark", "Wordmark typography", "Responsive favicon marks"] },
  { id: "bd-10", name: "Iconography", pillar: "BRAND_DESIGN", description: "Crafting bespoke vector icon suites, glyph systems, and functional UI symbols.", underlyingSkills: ["Grid-aligned glyphs", "Stroke vs fill iconography", "Bespoke symbol systems", "Export production", "Icon font compilation"] },
  { id: "bd-11", name: "Typography", pillar: "BRAND_DESIGN", description: "Curating and designing primary/secondary type pairings, bespoke letterforms, and editorial hierarchy.", underlyingSkills: ["Type pairing strategy", "Custom lettering & numerals", "Type scale ratios", "Editorial kerning specs", "Web & print font licensing"] },
  { id: "bd-12", name: "Colour Palette", pillar: "BRAND_DESIGN", description: "Engineering proprietary color systems with dominant hues, accent tones, and digital/print tint scales.", underlyingSkills: ["Dominant & accent harmony", "Pantone coated/uncoated", "CMYK print formulas", "RGB & HEX digital tokens", "Contrast accessibility"] },
  { id: "bd-13", name: "Patterns", pillar: "BRAND_DESIGN", description: "Creating distinctive geometric patterns, textures, and generative visual motifs.", underlyingSkills: ["Geometric seamless tiles", "Vector generative motifs", "Brand texture overlays", "Packaging wrap patterns", "Architectural spatial motifs"] },
  { id: "bd-14", name: "Brand Collaterals", pillar: "BRAND_DESIGN", description: "Designing stationery, pitch decks, business cards, merchandise, social kits, and physical ephemera.", underlyingSkills: ["Stationery suites", "Investor deck templates", "Social media design kits", "Merchandise & swag", "Environmental signage"] },
  { id: "bd-15", name: "Motion Graphics", pillar: "BRAND_DESIGN", description: "Animating logo stings, brand idents, kinetic typography, and motion design guidelines.", underlyingSkills: ["Logo sting animation", "Kinetic typography", "Lottie / WebGL animations", "Brand reel editing", "Motion curve guidelines"] },
]

export const ALL_DESIGN_CAPABILITIES = [
  ...PRODUCT_DESIGN_CAPABILITIES,
  ...DIGITAL_DESIGN_CAPABILITIES,
  ...BRAND_DESIGN_CAPABILITIES,
]

// ─────────────────────────────────────────────────────────────────────────────
// 2. M.O.N.K. PROCESS LAYER (4 OPERATING STAGES)
// ─────────────────────────────────────────────────────────────────────────────

export const MONK_PROCESS_STAGES: MonkProcessStage[] = [
  {
    id: "MINDFUL_DISCOVERY",
    code: "M",
    title: "M — Mindful Discovery",
    name: "Mindful Discovery",
    subtitle: "Context, Empathy & Problem Space",
    description: "Understanding the design challenge through user research, market analysis and interviews, resulting in a clear understanding of the problem and context.",
    competencies: [
      "User Understanding",
      "Market Research",
      "User Research",
      "Interviews",
      "Trend Analysis",
      "Context Understanding",
      "Requirement Understanding",
      "Problem Exploration",
    ],
    pillarExamples: {
      product: "Understand users, physical usage context, ergonomics and hardware market.",
      digital: "Understand users, digital journeys, drop-offs and behavioral analytics.",
      brand: "Understand audience, competitive landscape and cultural context.",
    },
  },
  {
    id: "ORGANIZED_DEFINITION",
    code: "O",
    title: "O — Organized Definition",
    name: "Organized Definition",
    subtitle: "Synthesis, Strategy & Core Challenge",
    description: "Synthesising findings, identifying insights and defining the core challenge, resulting in a clear design brief or problem statement.",
    competencies: [
      "Research Synthesis",
      "Insight Identification",
      "Problem Definition",
      "Opportunity Definition",
      "Design Brief",
      "Problem Statement",
      "Prioritisation",
      "Design Direction",
    ],
    pillarExamples: {
      product: "Define physical product specs, target BOM, and engineering constraints.",
      digital: "Define information architecture, user stories, and technical scope.",
      brand: "Define brand positioning, personality archetypes, and messaging strategy.",
    },
  },
  {
    id: "NONCONFORMIST_DESIGN",
    code: "N",
    title: "N — Nonconformist Design",
    name: "Nonconformist Design",
    subtitle: "Ideation, Rapid Prototyping & Feasibility",
    description: "Brainstorming, rapid prototyping and co-creation with clients, with an outcome of diverse innovative solutions tested for feasibility.",
    competencies: [
      "Brainstorming",
      "Ideation",
      "Concept Development",
      "Co-creation",
      "Rapid Prototyping",
      "Visual Exploration",
      "Interaction Exploration",
      "Design Exploration",
      "Concept Evaluation",
      "Feasibility",
    ],
    pillarExamples: {
      product: "Iterative SolidWorks CAD surfacing, ergonomic foam models, and 3D print prototyping.",
      digital: "High-fidelity Figma screens, interactive Framer prototypes, and micro-animations.",
      brand: "Exploratory vector logomarks, typography experiments, and tactile packaging dielines.",
    },
  },
  {
    id: "KARMA_DELIVERY",
    code: "K",
    title: "K — Karma Delivery",
    name: "Karma Delivery",
    subtitle: "Refinement, Implementation & End-to-End QA",
    description: "Refining, testing and implementing the best solution, including final iterations, launching and monitoring with end-to-end engineering support.",
    competencies: [
      "Refinement",
      "Testing",
      "Final Iteration",
      "Production",
      "Implementation",
      "Launch",
      "Monitoring",
      "Design QA",
      "Client Handoff",
      "Outcome Evaluation",
    ],
    pillarExamples: {
      product: "DFM tooling sign-off, supplier QA, and first article inspection (FAI).",
      digital: "Developer handoff specs, design token sync, accessibility audit, and live launch QA.",
      brand: "Comprehensive brand guideline book, print-ready vector files, and asset handoff.",
    },
  },
]

// ─────────────────────────────────────────────────────────────────────────────
// 3. TEAM MEMBER DETAILED PROFILE & CONTRACTOR INTERFACES
// ─────────────────────────────────────────────────────────────────────────────

export interface WeekAllocation {
  weekLabel: string
  allocatedHours: number
  capacityHours: number
  utilizationPct: number
  projects: Array<{
    projectName: string
    hours: number
    role: string
  }>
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
  primaryCapability: "Product Design" | "Digital Design" | "Brand Design"
  secondaryCapability: "Product Design" | "Digital Design" | "Brand Design"
  specialisation: string
  monkStrength: "Mindful Discovery" | "Organized Definition" | "Nonconformist Design" | "Karma Delivery"
  supportingCapabilities: string[]
  skills: MemberCompetencyItem[]
  weeklyAllocations: WeekAllocation[]
  activeTask?: {
    taskName: string
    projectName: string
    isTimerRunning: boolean
    timerSeconds: number
  }
}

export interface ContractorProfile {
  id: string
  name: string
  title: string
  location: string
  hourlyRateINR: number
  hourlyRateUSD: number
  primaryPillar: DesignPillar
  skills: string[]
  availability: "AVAILABLE_NOW" | "BOOKED" | "PART_TIME"
  rating: number
  completedProjectsCount: number
  portfolioUrl: string
  email: string
  bookedProjectId?: string
}

export type TeamMemberResource = TeamMemberDetailedProfile

// ─────────────────────────────────────────────────────────────────────────────
// 4. DEFAULT PRATIK JAGTAP STUDIO DIRECTOR PROFILE
// ─────────────────────────────────────────────────────────────────────────────

export const DEFAULT_TEAM_PROFILES: TeamMemberDetailedProfile[] = [
  {
    id: "abe55fcd-5351-4ec6-b528-41c8ba192c0c",
    name: "Pratik Jagtap",
    role: "Studio Director & Principal Designer",
    email: "pratik.2093@gmail.com",
    phone: "+91 98230 11223",
    location: "Pune / Mumbai, IN",
    bio: "Principal design director leading multi-disciplinary creative direction across Product Design, Digital Design, and Brand Design. 12+ years design craft.",
    department: "LEADERSHIP",
    employmentType: "FULL_TIME",
    hourlyRateINR: 3500,
    hourlyRateUSD: 45,
    weeklyCapacityHours: 40,
    joinedDate: "2022-01-10",
    primaryCapability: "Digital Design",
    secondaryCapability: "Brand Design",
    specialisation: "Interaction Design & Design Systems",
    monkStrength: "Nonconformist Design",
    supportingCapabilities: [
      "UX Research & Strategy",
      "Wireframing & Prototyping",
      "Visual Design Systems",
      "Product Concept",
      "Brand Positioning",
    ],
    skills: [
      { skillId: "dd-05", skillName: "Interaction Design", pillar: "DIGITAL_DESIGN", level: 5, levelTag: "L5", levelName: "Define", verifiedProjectsCount: 34 },
      { skillId: "dd-08", skillName: "Visual Design Systems", pillar: "DIGITAL_DESIGN", level: 5, levelTag: "L5", levelName: "Define", verifiedProjectsCount: 30 },
      { skillId: "dd-01", skillName: "UX Research & Strategy", pillar: "DIGITAL_DESIGN", level: 4, levelTag: "L4", levelName: "Lead", verifiedProjectsCount: 26 },
      { skillId: "dd-02", skillName: "Wireframing & Prototyping", pillar: "DIGITAL_DESIGN", level: 5, levelTag: "L5", levelName: "Define", verifiedProjectsCount: 32 },
      { skillId: "dd-06", skillName: "User Flow Optimization", pillar: "DIGITAL_DESIGN", level: 4, levelTag: "L4", levelName: "Lead", verifiedProjectsCount: 22 },
      { skillId: "dd-03", skillName: "Usability Testing", pillar: "DIGITAL_DESIGN", level: 4, levelTag: "L4", levelName: "Lead", verifiedProjectsCount: 18 },
      { skillId: "bd-05", skillName: "Brand Positioning", pillar: "BRAND_DESIGN", level: 4, levelTag: "L4", levelName: "Lead", verifiedProjectsCount: 24 },
      { skillId: "bd-09", skillName: "Brand Logo", pillar: "BRAND_DESIGN", level: 4, levelTag: "L4", levelName: "Lead", verifiedProjectsCount: 20 },
      { skillId: "pd-01", skillName: "Product Concept", pillar: "PRODUCT_DESIGN", level: 3, levelTag: "L3", levelName: "Own", verifiedProjectsCount: 12 },
      { skillId: "pd-06", skillName: "Color, Material & Finish Design", pillar: "PRODUCT_DESIGN", level: 3, levelTag: "L3", levelName: "Own", verifiedProjectsCount: 10 },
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

export const DEFAULT_CONTRACTORS: ContractorProfile[] = [
  {
    id: "cnt-01",
    name: "Arjun Mehta",
    title: "Senior Three.js / WebGL Creative Developer",
    location: "Bengaluru, IN (Remote)",
    hourlyRateINR: 2800,
    hourlyRateUSD: 35,
    primaryPillar: "DIGITAL_DESIGN",
    skills: ["Design for Emerging Technologies", "Wireframing & Prototyping", "Integration"],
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
    primaryPillar: "BRAND_DESIGN",
    skills: ["Packaging Design", "Brand Logo", "Brand Positioning"],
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
    primaryPillar: "PRODUCT_DESIGN",
    skills: ["3D Modeling & Visualization", "Design for Manufacturability", "Color, Material & Finish Design"],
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
    primaryPillar: "DIGITAL_DESIGN",
    skills: ["Visual Design Systems", "Responsive Design", "Mobile App UI/UX Design"],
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

  const reconciled: TeamMemberDetailedProfile[] = []

  dbUsers.forEach(u => {
    const existing = memoryProfiles.find(
      p => p.id === u.id || p.email.toLowerCase() === (u.email || "").toLowerCase() || (u.supabase_id && p.id === u.supabase_id)
    )

    if (existing) {
      existing.name = u.name || existing.name
      existing.role = u.role || existing.role
      existing.email = u.email || existing.email
      existing.id = u.id
      reconciled.push(existing)
    } else {
      const isDirector = u.role === "DIRECTOR"
      const isPM = u.role === "PM"
      const isEngineer = u.role === "ENGINEER"

      const primaryPillar: "Product Design" | "Digital Design" | "Brand Design" = isEngineer
        ? "Product Design"
        : "Digital Design"

      const newProf: TeamMemberDetailedProfile = {
        id: u.id,
        name: u.name || "Studio Member",
        role: u.role || "DESIGNER",
        email: u.email || "",
        phone: "+91 98000 11000",
        location: "Mumbai / Bengaluru, IN",
        bio: `Studio ${u.role || "Designer"} executing multi-disciplinary deliverables across Product, Digital, and Brand at deMONK.`,
        department: isDirector ? "LEADERSHIP" : isEngineer ? "HARDWARE" : "DIGITAL",
        employmentType: "FULL_TIME",
        hourlyRateINR: isDirector ? 3500 : isPM ? 2800 : 2000,
        hourlyRateUSD: isDirector ? 45 : isPM ? 35 : 25,
        weeklyCapacityHours: 40,
        joinedDate: u.created_at ? u.created_at.split("T")[0] : "2024-01-01",
        primaryCapability: primaryPillar,
        secondaryCapability: "Brand Design",
        specialisation: isEngineer ? "3D Modeling & DFM" : "Visual Design Systems & Prototyping",
        monkStrength: "Nonconformist Design",
        supportingCapabilities: ["Wireframing & Prototyping", "UX Research & Strategy"],
        skills: [
          { skillId: "dd-08", skillName: "Visual Design Systems", pillar: "DIGITAL_DESIGN", level: 4, levelTag: "L4", levelName: "Lead", verifiedProjectsCount: 4 },
          { skillId: "dd-02", skillName: "Wireframing & Prototyping", pillar: "DIGITAL_DESIGN", level: 4, levelTag: "L4", levelName: "Lead", verifiedProjectsCount: 3 },
          { skillId: "dd-05", skillName: "Interaction Design", pillar: "DIGITAL_DESIGN", level: 4, levelTag: "L4", levelName: "Lead", verifiedProjectsCount: 3 },
          { skillId: "bd-05", skillName: "Brand Positioning", pillar: "BRAND_DESIGN", level: 3, levelTag: "L3", levelName: "Own", verifiedProjectsCount: 2 },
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

export function addContractor(contractor: Omit<ContractorProfile, "id">): ContractorProfile {
  const newContractor: ContractorProfile = {
    id: `cnt-${Date.now()}`,
    ...contractor,
    rating: contractor.rating || 5.0,
    completedProjectsCount: contractor.completedProjectsCount || 0,
    availability: contractor.availability || "AVAILABLE_NOW",
  }
  memoryContractors = [newContractor, ...memoryContractors]
  return newContractor
}

export function deleteContractor(id: string): boolean {
  const initialLen = memoryContractors.length
  memoryContractors = memoryContractors.filter(c => c.id !== id)
  return memoryContractors.length < initialLen
}

export function bookContractor(contractorId: string, projectId: string): ContractorProfile | null {
  const cnt = memoryContractors.find(c => c.id === contractorId)
  if (!cnt) return null
  cnt.availability = "BOOKED"
  cnt.bookedProjectId = projectId
  return cnt
}
