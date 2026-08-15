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
  // 1. PRODUCT DESIGN — deMONK M.O.N.K. MASTER BLUEPRINT (CROSS-FUNCTIONAL)
  // ─────────────────────────────────────────────────────────────────────────────
  {
    id: "tpl-product-monk",
    name: "Product Design M.O.N.K. Framework",
    serviceType: "INDUSTRIAL_DESIGN",
    discipline: "PRODUCT_DESIGN",
    description: "Cross-functional hardware delivery: BD scoping, PM governance, 3D CAD Class-A surfacing, CMF specs, DFM tooling & prototyping",
    defaultMarginPct: 25,
    defaultCommissionPct: 5,
    defaultBufferPct: 10,
    stages: [
      {
        stageName: "M.1: BD Scoping & Commercial Alignment (Mindful Discovery)",
        roleName: "Director",
        hrsPerPerson: 10,
        numPeople: 1,
        hourlyRate: 2500,
        isPreTask: true,
        tasks: [
          {
            name: "Commercial Scope, Client Kickoff & Target BOM Lock",
            description: "Review client product requirements, align target BOM cost models, tooling budgets, and execute SOW agreement",
            estimatedHours: 10,
            priority: "P1",
            subtasks: [
              "Review client product brief & commercial constraints",
              "Align target BOM cost and tooling investment budget",
              "Draft & execute Master SOW Agreement",
            ],
          },
        ],
      },
      {
        stageName: "M.2: Hardware Benchmark & Ergonomic Context (Mindful Discovery)",
        roleName: "Design Lead",
        hrsPerPerson: 18,
        numPeople: 1,
        hourlyRate: 2000,
        isPreTask: true,
        tasks: [
          {
            name: "Hardware Benchmark Teardowns & Ergonomic Context Study",
            description: "Teardowns of competitor mechanisms, P5-P95 anthropometric grip exploration, and thermal/power form-factor envelopes",
            estimatedHours: 18,
            priority: "P1",
            subtasks: [
              "Competitor physical teardowns & mechanism benchmarks",
              "P5-P95 user anthropometric grip mapping",
              "Thermal & ingress protection constraint analysis (IP67, CE, FCC)",
            ],
          },
        ],
      },
      {
        stageName: "O.1: Project Sprint Schedule & Governance (Organized Definition)",
        roleName: "Project Manager",
        hrsPerPerson: 12,
        numPeople: 1,
        hourlyRate: 2000,
        tasks: [
          {
            name: "Hardware Sprint Milestones & Vendor Timeline Lock",
            description: "Establish 4-stage M.O.N.K. milestone delivery dates, client review checkpoints, and allocate CAD/DFM engineering resources",
            estimatedHours: 12,
            priority: "P1",
            subtasks: [
              "Map 4-stage M.O.N.K. milestone delivery dates",
              "Set client review checkpoints & prototype delivery schedule",
              "Allocate lead CAD designer and DFM engineer resources",
            ],
          },
        ],
      },
      {
        stageName: "O.2: Architecture Envelope & Material Selection (Organized Definition)",
        roleName: "Design Lead",
        hrsPerPerson: 20,
        numPeople: 1,
        hourlyRate: 2000,
        tasks: [
          {
            name: "Mechanical Architecture Envelope & DFM Material Matrix",
            description: "Define internal PCB keep-out zones, battery mounts, thermal airflow channels, and polymer/metal resin specifications",
            estimatedHours: 20,
            priority: "P1",
            subtasks: [
              "Internal component packaging volume study",
              "Thermal airflow channels & battery mounting layout",
              "Polymer & alloy selection matrix (PC-ABS, POM, 6061-T6 Aluminum)",
            ],
          },
        ],
      },
      {
        stageName: "N.1: 3D CAD Surfacing & SolidWorks Detailing (Nonconformist Design)",
        roleName: "Design Lead",
        hrsPerPerson: 40,
        numPeople: 1,
        hourlyRate: 2000,
        tasks: [
          {
            name: "3D Parametric CAD Surfacing & Internal Mechanical Detailing",
            description: "Develop G2 surface curvature modeling, parametric SolidWorks part assemblies, screw bosses, snap-fits, and ribs",
            estimatedHours: 40,
            priority: "P1",
            subtasks: [
              "Rhino G2 surface curvature modeling",
              "Parametric SolidWorks assembly part tree",
              "Bosses, snap-fits, and structural rib reinforcement",
              "Mechanical assembly interference check",
            ],
          },
        ],
      },
      {
        stageName: "N.2: CMF Specs, KeyShot Renders & Prototyping (Nonconformist Design)",
        roleName: "Designer",
        hrsPerPerson: 35,
        numPeople: 1,
        hourlyRate: 1500,
        tasks: [
          {
            name: "CMF Palette KeyShot Renders & Functional 3D Print Testing",
            description: "Define Pantone/RAL palette, mold texturing (VDI 3400), KeyShot hero renders, and SLA 3D print deflection tests",
            estimatedHours: 35,
            priority: "P1",
            subtasks: [
              "CMF specification chart (Pantone/Anodization/Texture)",
              "KeyShot photo-real lighting studio hero renders",
              "High-resolution SLA prototype fabrication & snap-fit deflection test",
            ],
          },
        ],
      },
      {
        stageName: "K.1: DFM Moldflow & Tooling Vendor Package (Karma Delivery)",
        roleName: "Engineer",
        hrsPerPerson: 30,
        numPeople: 1,
        hourlyRate: 1800,
        tasks: [
          {
            name: "DFM Moldflow Simulation & Production GD&T 2D Drawings",
            description: "Injection gate locations, sink mark mitigation, tooling vendor review, GD&T 2D drawing pack, and STEP AP214 export",
            estimatedHours: 30,
            priority: "P1",
            subtasks: [
              "Moldflow analysis & injection gate location optimization",
              "Tooling supplier technical review & draft angle audit",
              "2D technical drawing package with GD&T callouts & STEP archive",
            ],
          },
        ],
      },
      {
        stageName: "K.2: First Article QA, Client Sign-off & Invoicing (Karma Delivery)",
        roleName: "Project Manager",
        hrsPerPerson: 10,
        numPeople: 1,
        hourlyRate: 2000,
        tasks: [
          {
            name: "FAI Inspection Checklist, Golden Sample Sign-off & Milestone Invoicing",
            description: "Coordinate First Article Inspection (FAI) dimensional audit, golden sample sign-off, and final invoice settlement",
            estimatedHours: 10,
            priority: "P1",
            subtasks: [
              "First Article Inspection (FAI) dimensional audit",
              "Client final milestone presentation & sign-off",
              "Final invoice clearance & CAD asset vault archiving",
            ],
          },
        ],
      },
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // 2. DIGITAL DESIGN — deMONK M.O.N.K. MASTER BLUEPRINT (CROSS-FUNCTIONAL)
  // ─────────────────────────────────────────────────────────────────────────────
  {
    id: "tpl-digital-monk",
    name: "Digital Design M.O.N.K. Framework",
    serviceType: "WEBSITE_DESIGN",
    discipline: "DIGITAL_DESIGN",
    description: "Cross-functional digital product delivery: BD scoping, PM sprint governance, UX research, Figma design systems, interaction modeling & dev handoff",
    defaultMarginPct: 25,
    defaultCommissionPct: 5,
    defaultBufferPct: 10,
    stages: [
      {
        stageName: "M.1: BD Scoping & Product Strategy Alignment (Mindful Discovery)",
        roleName: "Director",
        hrsPerPerson: 10,
        numPeople: 1,
        hourlyRate: 2500,
        isPreTask: true,
        tasks: [
          {
            name: "Commercial Scope, Product Vision & Stakeholder Discovery",
            description: "Conduct stakeholder workshop, align business conversion KPIs, define user success metrics, and execute SOW agreement",
            estimatedHours: 10,
            priority: "P1",
            subtasks: [
              "Conduct stakeholder product discovery workshop",
              "Define business conversion KPIs & user success metrics",
              "Draft & execute Master SOW Agreement",
            ],
          },
        ],
      },
      {
        stageName: "M.2: UX Research & Competitive Interaction Audit (Mindful Discovery)",
        roleName: "Design Lead",
        hrsPerPerson: 16,
        numPeople: 1,
        hourlyRate: 2000,
        isPreTask: true,
        tasks: [
          {
            name: "JTBD User Journey Mapping & Benchmark Funnel Analysis",
            description: "Map customer journeys and pain points, benchmark competitor interactions, and establish baseline analytics funnels",
            estimatedHours: 16,
            priority: "P1",
            subtasks: [
              "Map end-to-end customer journey & pain points",
              "Audit top 5 competitor UX/UI interaction benchmarks",
              "Synthesize UX friction points and conversion opportunities",
            ],
          },
        ],
      },
      {
        stageName: "O.1: Sprint Architecture & Governance Setup (Organized Definition)",
        roleName: "Project Manager",
        hrsPerPerson: 12,
        numPeople: 1,
        hourlyRate: 2000,
        tasks: [
          {
            name: "Digital Delivery Sprint Schedule & Milestone Governance",
            description: "Setup 2-week sprint backlog, milestone deliverable checkpoints, Figma critique cadence, and allocate UX/UI & dev resources",
            estimatedHours: 12,
            priority: "P1",
            subtasks: [
              "Setup 2-week sprint backlog and deliverable milestones",
              "Establish Figma design critique & client demo cadence",
              "Allocate lead UX/UI designer and frontend engineer",
            ],
          },
        ],
      },
      {
        stageName: "O.2: Information Architecture & Wireframing (Organized Definition)",
        roleName: "Design Lead",
        hrsPerPerson: 20,
        numPeople: 1,
        hourlyRate: 2000,
        tasks: [
          {
            name: "Sitemap Information Architecture & Responsive Layout Wireframes",
            description: "Construct navigation sitemaps, conversion funnels, desktop structural layouts, and mobile-first wireframe flows",
            estimatedHours: 20,
            priority: "P1",
            subtasks: [
              "Construct sitemap hierarchy & conversion funnels",
              "Desktop responsive structural layout wireframes",
              "Mobile-first responsive flow wireframes",
            ],
          },
        ],
      },
      {
        stageName: "N.1: Figma Design Tokens & Component Library (Nonconformist Design)",
        roleName: "Design Lead",
        hrsPerPerson: 40,
        numPeople: 1,
        hourlyRate: 2000,
        tasks: [
          {
            name: "Semantic Token System & WCAG AAA Component Library",
            description: "Semantic color tokens, typography scales, light/dark themes, auto-layout components, and WCAG 2.1 AAA accessibility",
            estimatedHours: 40,
            priority: "P1",
            subtasks: [
              "Semantic color palette, typography scale & elevation tokens",
              "Build auto-layout UI component variants (Buttons, Forms, Modals, Tables)",
              "WCAG 2.1 AAA color contrast and keyboard focus compliance",
            ],
          },
        ],
      },
      {
        stageName: "N.2: High-Fi UI Screens, Prototyping & Usability (Nonconformist Design)",
        roleName: "Designer",
        hrsPerPerson: 35,
        numPeople: 1,
        hourlyRate: 1500,
        tasks: [
          {
            name: "High-Fidelity UI Screens, Interactive Prototype & Usability Test",
            description: "Production UI designs for desktop & mobile, Framer/Figma clickable prototype, 5 user usability tests, and SUS scoring",
            estimatedHours: 35,
            priority: "P1",
            subtasks: [
              "Design desktop & mobile high-fidelity UI artboards",
              "Figma/Framer interactive click-through prototype",
              "Conduct 5 moderated user usability tests and calculate SUS score",
            ],
          },
        ],
      },
      {
        stageName: "K.1: Developer Handoff Specs & Design Tokens (Karma Delivery)",
        roleName: "Engineer",
        hrsPerPerson: 30,
        numPeople: 1,
        hourlyRate: 1800,
        tasks: [
          {
            name: "Tailwind CSS Token Mapping & Component Specifications",
            description: "Export Tailwind configuration, CSS variables, Storybook token parity, SVG icon suites, and engineer walkthrough",
            estimatedHours: 30,
            priority: "P1",
            subtasks: [
              "Export Tailwind config, CSS variables & Storybook tokens",
              "Engineer handoff walkthrough & component mapping",
              "Export optimized SVG icon and illustration asset suite",
            ],
          },
        ],
      },
      {
        stageName: "K.2: Design QA, Staging Audit & Client Handoff (Karma Delivery)",
        roleName: "Project Manager",
        hrsPerPerson: 10,
        numPeople: 1,
        hourlyRate: 2000,
        tasks: [
          {
            name: "Staging Visual QA, Client Sign-off & Launch Handover",
            description: "Audit visual QA on staging build, cross-browser responsiveness, Lighthouse Core Web Vitals, and client sign-off",
            estimatedHours: 10,
            priority: "P1",
            subtasks: [
              "Staging UI visual bug audit across browsers and viewports",
              "Lighthouse Core Web Vitals & accessibility validation",
              "Client milestone sign-off & production code repo handoff",
            ],
          },
        ],
      },
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // 3. BRAND DESIGN — deMONK M.O.N.K. MASTER BLUEPRINT (CROSS-FUNCTIONAL)
  // ─────────────────────────────────────────────────────────────────────────────
  {
    id: "tpl-brand-monk",
    name: "Brand Design M.O.N.K. Framework",
    serviceType: "BRAND_IDENTITY",
    discipline: "BRAND_DESIGN",
    description: "Cross-functional brand identity delivery: BD scoping, PM review cadence, verbal strategy, golden-ratio logomarks, packaging dielines & brand book",
    defaultMarginPct: 25,
    defaultCommissionPct: 5,
    defaultBufferPct: 10,
    stages: [
      {
        stageName: "M.1: BD Scoping & Brand Origin Alignment (Mindful Discovery)",
        roleName: "Director",
        hrsPerPerson: 10,
        numPeople: 1,
        hourlyRate: 2500,
        isPreTask: true,
        tasks: [
          {
            name: "Commercial Scope, Brand Origin Vision & Deliverable Lock",
            description: "Founder intake discovery workshop, itemize collateral SKUs, lock revision limit rules, and execute Master SOW Agreement",
            estimatedHours: 10,
            priority: "P1",
            subtasks: [
              "Conduct founder brand intake discovery session",
              "Itemize collateral deliverables and revision limits",
              "Draft & execute Master SOW Agreement",
            ],
          },
        ],
      },
      {
        stageName: "M.2: Cultural Semiotics & Category Positioning (Mindful Discovery)",
        roleName: "Design Lead",
        hrsPerPerson: 14,
        numPeople: 1,
        hourlyRate: 2000,
        isPreTask: true,
        tasks: [
          {
            name: "Brand Semiotics Audit & Market Disruption Mapping",
            description: "Competitor visual semiotics audit, target audience psychographics, brand archetype, and communication whitespace",
            estimatedHours: 14,
            priority: "P1",
            subtasks: [
              "Audit competitor visual semiotics and whitespace matrix",
              "Target demographic psychographic & cultural profile",
              "Brand archetype definition and communication opportunity space",
            ],
          },
        ],
      },
      {
        stageName: "O.1: Brand Rollout Schedule & Governance (Organized Definition)",
        roleName: "Project Manager",
        hrsPerPerson: 10,
        numPeople: 1,
        hourlyRate: 2000,
        tasks: [
          {
            name: "Brand Identity Sprint Roadmap & Feedback Governance",
            description: "Establish 4-stage brand review schedule, presentation checkpoints, feedback turnaround rules, and allocate design team",
            estimatedHours: 10,
            priority: "P1",
            subtasks: [
              "Map 4-stage M.O.N.K. brand milestone review dates",
              "Establish client presentation milestones & revision rounds",
              "Allocate brand strategist and packaging designer",
            ],
          },
        ],
      },
      {
        stageName: "O.2: Verbal Strategy & Naming Architecture (Organized Definition)",
        roleName: "Design Lead",
        hrsPerPerson: 16,
        numPeople: 1,
        hourlyRate: 2000,
        tasks: [
          {
            name: "Brand Manifesto, Core Messaging & Nomenclature Strategy",
            description: "Draft core brand manifesto, mission/vision statements, value pillars, taglines, and proprietary naming with trademark checks",
            estimatedHours: 16,
            priority: "P1",
            subtasks: [
              "Draft brand manifesto, mission/vision & value pillars",
              "Tagline & messaging framework development",
              "Proprietary naming ideation & preliminary trademark checks",
            ],
          },
        ],
      },
      {
        stageName: "N.1: Bespoke Vector Logomark & Monograms (Nonconformist Design)",
        roleName: "Design Lead",
        hrsPerPerson: 35,
        numPeople: 1,
        hourlyRate: 2000,
        tasks: [
          {
            name: "Golden Ratio Vector Logomark & Responsive Marks",
            description: "3 creative logo directions, golden-ratio grid vector precision, responsive lockups (Horizontal, Stacked, Icon Favicon)",
            estimatedHours: 35,
            priority: "P1",
            subtasks: [
              "3 distinct creative logo direction explorations",
              "Golden ratio grid construction & vector precision",
              "Responsive lockups (Horizontal, Stacked, App Icon Favicon)",
            ],
          },
        ],
      },
      {
        stageName: "N.2: Color Palette, Typography & Packaging Dielines (Nonconformist Design)",
        roleName: "Designer",
        hrsPerPerson: 30,
        numPeople: 1,
        hourlyRate: 1500,
        tasks: [
          {
            name: "Pantone Color System, Typography Pairing & Structural Packaging",
            description: "Pantone/CMYK/RGB color formulas, editorial type hierarchy, seamless packaging patterns, structural dielines, and 3D renders",
            estimatedHours: 30,
            priority: "P1",
            subtasks: [
              "Pantone/CMYK/RGB color formula & type hierarchy guide",
              "Seamless geometric vector packaging patterns",
              "Packaging box structural dieline drafting & 3D renders",
            ],
          },
        ],
      },
      {
        stageName: "K.1: Master Brand Guidelines Book & Print Specs (Karma Delivery)",
        roleName: "Design Lead",
        hrsPerPerson: 25,
        numPeople: 1,
        hourlyRate: 2000,
        tasks: [
          {
            name: "Comprehensive Brand Manual (50+ Pages) & Pre-Press Proofs",
            description: "Master brand book (Logo usage, clearspace, color formulas, typography rules, collateral kits) and pre-press color profiles",
            estimatedHours: 25,
            priority: "P1",
            subtasks: [
              "Master brand guidelines book (Logo, Color, Type, Collateral)",
              "Pre-press color profile proofing (FOGRA39 / GRACoL)",
              "Special print finish specs (Spot UV, Foil Stamping, Embossing)",
            ],
          },
        ],
      },
      {
        stageName: "K.2: Vector Asset Vault & Final Client Handoff (Karma Delivery)",
        roleName: "Project Manager",
        hrsPerPerson: 10,
        numPeople: 1,
        hourlyRate: 2000,
        tasks: [
          {
            name: "Master Vector Vault Package & Client Sign-off",
            description: "Package high-resolution print vector files (AI, EPS, SVG, PDF), deliver client reveal presentation, and settle final invoice",
            estimatedHours: 10,
            priority: "P1",
            subtasks: [
              "Organize master vector archive (AI, EPS, SVG, PDF)",
              "Client leadership brand reveal presentation & sign-off",
              "Final milestone clearance and asset vault delivery",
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
