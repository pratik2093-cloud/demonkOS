export interface TemplateSubtask {
  name: string
}

export interface TemplateTask {
  name: string
  description?: string
  estimatedHours: number
  priority: "P1" | "P2" | "P3"
  subtasks: string[]
}

export interface TemplateStage {
  stageName: string
  roleName: string
  hrsPerPerson: number
  numPeople: number
  hourlyRate: number
  isPreTask?: boolean
  tasks: TemplateTask[]
}

export interface MasterProjectTemplate {
  id: string
  name: string
  serviceType: string
  discipline: "PRODUCT_DESIGN" | "DIGITAL_DESIGN" | "BRAND_DESIGN"
  description: string
  defaultMarginPct: number
  defaultCommissionPct: number
  defaultBufferPct: number
  stages: TemplateStage[]
}

export const MASTER_TEMPLATES: MasterProjectTemplate[] = [
  // ─────────────────────────────────────────────────────────────────────────────
  // 1. PRODUCT DESIGN — deMONK M.O.N.K. MASTER BLUEPRINT
  // ─────────────────────────────────────────────────────────────────────────────
  {
    id: "tpl-product-monk",
    name: "Product Design M.O.N.K. Framework",
    serviceType: "INDUSTRIAL_DESIGN",
    discipline: "PRODUCT_DESIGN",
    description: "Industrial hardware engineering, 3D CAD Class-A surfacing, CMF specifications, DFM tooling & prototyping",
    defaultMarginPct: 25,
    defaultCommissionPct: 5,
    defaultBufferPct: 10,
    stages: [
      {
        stageName: "M — Mindful Discovery (Product Research & Context)",
        roleName: "Director",
        hrsPerPerson: 20,
        numPeople: 1,
        hourlyRate: 2500,
        isPreTask: true,
        tasks: [
          {
            name: "Hardware Market Research & Competitor Benchmarking",
            description: "Physical teardowns, target BOM cost model, regulatory compliance, and thermal/power form-factor envelopes",
            estimatedHours: 10,
            priority: "P1",
            subtasks: [
              "Hardware competitor form-factor audit",
              "BOM target & manufacturing tier analysis",
              "Regulatory & ingress constraints (IP67, CE, FCC)",
            ],
          },
          {
            name: "Anthropometric Grip & Ergonomic Context Study",
            description: "Target user percentiles (P5 to P95), center-of-gravity balance, and tactile handling requirements",
            estimatedHours: 10,
            priority: "P1",
            subtasks: [
              "User percentile grip exploration",
              "Center-of-gravity & weight balance mapping",
              "Environmental usage context documentation",
            ],
          },
        ],
      },
      {
        stageName: "O — Organized Definition (Architecture & Material Selection)",
        roleName: "Project Manager",
        hrsPerPerson: 25,
        numPeople: 1,
        hourlyRate: 2000,
        tasks: [
          {
            name: "Mechanical Design Brief & Internal Architecture Envelope",
            description: "Define internal PCB keep-out zones, connector access, battery mounts, and thermal heat sink dissipation",
            estimatedHours: 12,
            priority: "P1",
            subtasks: [
              "Internal component packaging volume study",
              "Thermal vent & airflow channel layout",
              "Cable routing & connector accessibility specs",
            ],
          },
          {
            name: "Material Selection & DFM Strategy Specification",
            description: "Select production polymer resins, metal alloys, draft angles, and injection mold parting lines",
            estimatedHours: 13,
            priority: "P2",
            subtasks: [
              "Polymer grade selection (PC-ABS, POM, PEEK)",
              "Alloy specification (6061-T6 Aluminum / Stainless)",
              "Preliminary parting line & draft angle matrix",
            ],
          },
        ],
      },
      {
        stageName: "N — Nonconformist Design (3D CAD, CMF & Prototyping)",
        roleName: "Designer",
        hrsPerPerson: 60,
        numPeople: 2,
        hourlyRate: 1800,
        tasks: [
          {
            name: "3D Class-A Surfacing & SolidWorks Assemblies",
            description: "Parametric solid modeling, G2 curvature continuity, screw bosses, snap-fits, and rib reinforcements",
            estimatedHours: 40,
            priority: "P1",
            subtasks: [
              "Rhino G2 surface curvature modeling",
              "Parametric SolidWorks part tree architecture",
              "Bosses, snap-fits, and structural rib detailing",
              "Mechanical assembly interference check",
            ],
          },
          {
            name: "Color, Material & Finish (CMF) & KeyShot Rendering",
            description: "Define Pantone/RAL palette, mold texturing standards (VDI 3400), and photo-real studio hero renders",
            estimatedHours: 20,
            priority: "P2",
            subtasks: [
              "CMF specification chart (Pantone/Anodization/Texture)",
              "KeyShot photo-real lighting studio setup",
              "Render deliverable package (360 views & details)",
            ],
          },
          {
            name: "Physical SLA/SLS 3D Print Prototyping & Tolerance Testing",
            description: "Fabricate functional prototypes, test snap-fit deflections, and validate ergonomics",
            estimatedHours: 20,
            priority: "P1",
            subtasks: [
              "High-resolution SLA prototype fabrication",
              "Snap-fit deflection & insertion force test",
              "Physical ergonomic handling validation",
            ],
          },
        ],
      },
      {
        stageName: "K — Karma Delivery (DFM Tooling & Production Handoff)",
        roleName: "Engineer",
        hrsPerPerson: 40,
        numPeople: 1,
        hourlyRate: 2200,
        tasks: [
          {
            name: "DFM Moldflow Simulation & Tooling Vendor Sign-off",
            description: "Simulate injection gate locations, sink mark mitigation, weld line positions, and cooling channels",
            estimatedHours: 20,
            priority: "P1",
            subtasks: [
              "Moldflow analysis & gate location optimization",
              "Tooling supplier technical review",
              "Draft angle & wall thickness final audit",
            ],
          },
          {
            name: "Production 2D Drawings (GD&T) & Final STEP Package",
            description: "Draft 2D technical drawings with GD&T tolerances, export STEP/IGES production packages, and FAI guidelines",
            estimatedHours: 20,
            priority: "P1",
            subtasks: [
              "2D technical drawing package with GD&T datum callouts",
              "Master STEP AP214 / IGES archive build",
              "First Article Inspection (FAI) quality checklist",
            ],
          },
        ],
      },
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // 2. DIGITAL DESIGN — deMONK M.O.N.K. MASTER BLUEPRINT
  // ─────────────────────────────────────────────────────────────────────────────
  {
    id: "tpl-digital-monk",
    name: "Digital Design M.O.N.K. Framework",
    serviceType: "WEBSITE_DESIGN",
    discipline: "DIGITAL_DESIGN",
    description: "End-to-end digital product design, UX research, Figma design systems, interaction modeling, and web/app handoff",
    defaultMarginPct: 25,
    defaultCommissionPct: 5,
    defaultBufferPct: 10,
    stages: [
      {
        stageName: "M — Mindful Discovery (UX Research & User Understanding)",
        roleName: "Director",
        hrsPerPerson: 18,
        numPeople: 1,
        hourlyRate: 2500,
        isPreTask: true,
        tasks: [
          {
            name: "Stakeholder Alignment & User Journey Mapping",
            description: "Define business metrics, Jobs-to-be-Done (JTBD), user empathy maps, and core pain points",
            estimatedHours: 10,
            priority: "P1",
            subtasks: [
              "Conduct stakeholder requirements workshop",
              "Map end-to-end customer journey & pain points",
              "Define product success KPIs (LTV, conversion, drop-off)",
            ],
          },
          {
            name: "Competitive Interaction Audit & Analytics Baseline",
            description: "Audit top benchmark products, analyze conversion funnels, and identify interaction opportunities",
            estimatedHours: 8,
            priority: "P2",
            subtasks: [
              "Competitor UX/UI interaction benchmark",
              "Baseline analytics & conversion funnel analysis",
              "Identify UX friction points and whitespace",
            ],
          },
        ],
      },
      {
        stageName: "O — Organized Definition (Information Architecture & Wireframing)",
        roleName: "Project Manager",
        hrsPerPerson: 25,
        numPeople: 1,
        hourlyRate: 2000,
        tasks: [
          {
            name: "Information Architecture & User Flow Optimization",
            description: "Construct navigation sitemaps, reduce click-depth, and optimize primary onboarding & checkout flows",
            estimatedHours: 12,
            priority: "P1",
            subtasks: [
              "Sitemap structure & navigation hierarchy",
              "Core user flow diagrams (Onboarding, Actions, Settings)",
              "Edge-case state mapping (Empty, Error, Loading)",
            ],
          },
          {
            name: "Low-Fidelity Responsive Layout Wireframing",
            description: "Draft structural layout wireframes across mobile, tablet, and desktop breakpoints",
            estimatedHours: 13,
            priority: "P1",
            subtasks: [
              "Desktop responsive structural wireframes",
              "Mobile-first responsive flow wireframes",
              "Stakeholder wireframe walkthrough & approval",
            ],
          },
        ],
      },
      {
        stageName: "N — Nonconformist Design (Design System & High-Fi Prototyping)",
        roleName: "Designer",
        hrsPerPerson: 65,
        numPeople: 2,
        hourlyRate: 1600,
        tasks: [
          {
            name: "Figma Design Tokens & Semantic Component Library",
            description: "Build auto-layout component library, typography scales, light/dark tokens, and WCAG AAA accessibility",
            estimatedHours: 30,
            priority: "P1",
            subtasks: [
              "Semantic color tokens & typography scale",
              "Core UI component variants (Buttons, Modals, Forms, Tables)",
              "WCAG 2.1 AAA color contrast & focus state compliance",
            ],
          },
          {
            name: "High-Fidelity UI Screens & Interactive Micro-Interactions",
            description: "Production UI designs for all screens with click-through prototypes and micro-animation specs",
            estimatedHours: 25,
            priority: "P1",
            subtasks: [
              "Desktop & mobile high-fidelity UI artboards",
              "Interactive Figma/Framer prototype flows",
              "Micro-interaction & transition curves (cubic-bezier)",
            ],
          },
          {
            name: "Usability Testing & UX Refinement Iterations",
            description: "Conduct 5 moderated user testing sessions, calculate System Usability Scale (SUS), and implement fixes",
            estimatedHours: 10,
            priority: "P2",
            subtasks: [
              "Conduct 5 moderated user usability tests",
              "Synthesize SUS usability score & issue severity",
              "Refine prototype based on user feedback",
            ],
          },
        ],
      },
      {
        stageName: "K — Karma Delivery (Engineering Handoff & Launch QA)",
        roleName: "Engineer",
        hrsPerPerson: 40,
        numPeople: 1,
        hourlyRate: 2000,
        tasks: [
          {
            name: "Developer Handoff Specs & Storybook Token Parity",
            description: "Export clean Tailwind CSS config, CSS tokens, React component specifications, and SVG icon suite",
            estimatedHours: 20,
            priority: "P1",
            subtasks: [
              "Tailwind token & CSS variable mapping",
              "Design handoff walkthrough with engineering",
              "Export optimized SVG icon & illustration package",
            ],
          },
          {
            name: "Design QA, Responsive Staging Audit & Lighthouse Check",
            description: "Perform visual QA on staging build, verify responsive breakpoints, and optimize Core Web Vitals",
            estimatedHours: 20,
            priority: "P1",
            subtasks: [
              "Staging UI visual bug audit & cross-browser check",
              "Accessibility & keyboard navigation verification",
              "Lighthouse Core Web Vitals & speed optimization",
            ],
          },
        ],
      },
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // 3. BRAND DESIGN — deMONK M.O.N.K. MASTER BLUEPRINT
  // ─────────────────────────────────────────────────────────────────────────────
  {
    id: "tpl-brand-monk",
    name: "Brand Design M.O.N.K. Framework",
    serviceType: "BRAND_IDENTITY",
    discipline: "BRAND_DESIGN",
    description: "Holistic brand positioning, verbal identity, golden-ratio logomark, packaging structural dielines, and master brand book",
    defaultMarginPct: 25,
    defaultCommissionPct: 5,
    defaultBufferPct: 10,
    stages: [
      {
        stageName: "M — Mindful Discovery (Brand Origin & Semiotics Audit)",
        roleName: "Director",
        hrsPerPerson: 16,
        numPeople: 1,
        hourlyRate: 2500,
        isPreTask: true,
        tasks: [
          {
            name: "Brand Discovery, Semiotics Audit & Audience Ethnography",
            description: "Deep-dive founder narrative, cultural semiotics, audience psychographics, and competitor visual mapping",
            estimatedHours: 8,
            priority: "P1",
            subtasks: [
              "Founder vision & brand intake discovery workshop",
              "Competitor visual semiotics & whitespace matrix",
              "Target demographic psychographic profile",
            ],
          },
          {
            name: "Market Positioning & Category Disruption Research",
            description: "Map brand positioning quadrants, brand archetype, and tone of voice opportunity space",
            estimatedHours: 8,
            priority: "P1",
            subtasks: [
              "Category positioning quadrant mapping",
              "Brand archetype definition (Outlaw, Creator, Sage)",
              "Tone of voice spectrum & communication whitespace",
            ],
          },
        ],
      },
      {
        stageName: "O — Organized Definition (Strategy, Manifesto & Nomenclature)",
        roleName: "Project Manager",
        hrsPerPerson: 20,
        numPeople: 1,
        hourlyRate: 2000,
        tasks: [
          {
            name: "Brand Strategy, Core Manifesto & Verbal Identity",
            description: "Draft core brand manifesto, mission/vision statements, value pillars, and taglines",
            estimatedHours: 10,
            priority: "P1",
            subtasks: [
              "Brand manifesto & origin story drafting",
              "Core value pillars & mission/vision formulation",
              "Tagline & messaging framework development",
            ],
          },
          {
            name: "Brand Nomenclature & Naming Architecture",
            description: "Create proprietary brand names, phonetic vetting, linguistic checks, and trademark screening",
            estimatedHours: 10,
            priority: "P2",
            subtasks: [
              "Nomenclature ideation (Coined, Associative, Descriptive)",
              "Phonetic vetting & global pronunciation check",
              "Preliminary trademark class pre-clearance",
            ],
          },
        ],
      },
      {
        stageName: "N — Nonconformist Design (Logo, Visual System & Packaging)",
        roleName: "Designer",
        hrsPerPerson: 55,
        numPeople: 2,
        hourlyRate: 1600,
        tasks: [
          {
            name: "Bespoke Vector Logomark & Monogram Exploration",
            description: "Develop golden-ratio vector mark concepts, responsive favicon variations, and monochrome lockups",
            estimatedHours: 25,
            priority: "P1",
            subtasks: [
              "3 distinct creative logo direction explorations",
              "Golden ratio grid construction & vector precision",
              "Responsive lockups (Horizontal, Stacked, Icon-only)",
            ],
          },
          {
            name: "Color Palette, Custom Typography & Vector Patterns",
            description: "Formulate Pantone coated/uncoated palette, bespoke typography pairing, and generative pattern motifs",
            estimatedHours: 15,
            priority: "P1",
            subtasks: [
              "Pantone/CMYK/RGB/HEX color system formula",
              "Editorial typography hierarchy & pairing guide",
              "Seamless geometric packaging pattern suite",
            ],
          },
          {
            name: "Structural Packaging Design & Tactile Dielines",
            description: "Engineer packaging box dielines, foil/emboss specs, unboxing rituals, and 3D mockup renders",
            estimatedHours: 15,
            priority: "P1",
            subtasks: [
              "Packaging structural dieline drafting",
              "Print finish specifications (Spot UV, Foil, Emboss)",
              "3D packaging renders & unboxing experience mapping",
            ],
          },
        ],
      },
      {
        stageName: "K — Karma Delivery (Brand Manual & Vector Asset Vault)",
        roleName: "Designer",
        hrsPerPerson: 35,
        numPeople: 1,
        hourlyRate: 1800,
        tasks: [
          {
            name: "Master Brand Identity Guidelines Book (50+ Pages)",
            description: "Produce comprehensive brand manual covering logo usage, color codes, typography rules, and collateral kits",
            estimatedHours: 20,
            priority: "P1",
            subtasks: [
              "Logo clearspace, sizing, and do/don't violation rules",
              "Social media kit, stationery suite, and deck templates",
              "Export digital PDF brand guidelines book",
            ],
          },
          {
            name: "Print-Ready Production Vector Asset Vault & Handoff",
            description: "Package high-resolution print vector files (EPS, AI, SVG, PDF), color profiles, and printer sign-offs",
            estimatedHours: 15,
            priority: "P1",
            subtasks: [
              "Organize master vector asset archive (AI, EPS, SVG, PNG)",
              "Pre-press color profile proofing (FOGRA39 / GRACoL)",
              "Final client asset delivery vault & archive sign-off",
            ],
          },
        ],
      },
    ],
  },
]

export function getMonkBlueprintForService(serviceType: string): MasterProjectTemplate {
  const norm = (serviceType || "").toUpperCase()
  if (
    norm.includes("PRODUCT") ||
    norm.includes("INDUSTRIAL") ||
    norm.includes("HARDWARE") ||
    norm.includes("CAD") ||
    norm.includes("CMF")
  ) {
    return MASTER_TEMPLATES[0] // Product Design M.O.N.K.
  }
  if (
    norm.includes("BRAND") ||
    norm.includes("IDENTITY") ||
    norm.includes("PACKAGING") ||
    norm.includes("COLLATERAL")
  ) {
    return MASTER_TEMPLATES[2] // Brand Design M.O.N.K.
  }
  return MASTER_TEMPLATES[1] // Digital Design M.O.N.K. (Default)
}
