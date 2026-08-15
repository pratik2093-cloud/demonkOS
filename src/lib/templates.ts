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
  isPreTask?: boolean // Business Development or Pre-Project PM scoping
  tasks: TemplateTask[]
}

export interface MasterProjectTemplate {
  id: string
  name: string
  serviceType: string
  description: string
  defaultMarginPct: number
  defaultCommissionPct: number
  defaultBufferPct: number
  stages: TemplateStage[]
}

export const MASTER_TEMPLATES: MasterProjectTemplate[] = [
  // ── 1. DIGITAL UI/UX & WEBSITE MASTER TEMPLATE (13-STAGE MODEL + BD/PM) ──
  {
    id: "tpl-web-master",
    name: "13-Stage Digital Web & UI/UX Master Template",
    serviceType: "WEBSITE_DESIGN",
    description: "Complete end-to-end design & development system with BD scoping, PM governance, and developer handoff",
    defaultMarginPct: 25,
    defaultCommissionPct: 5,
    defaultBufferPct: 10,
    stages: [
      {
        stageName: "0. Business Development & Scoping (Pre-Project)",
        roleName: "Director",
        hrsPerPerson: 10,
        numPeople: 1,
        hourlyRate: 2500,
        isPreTask: true,
        tasks: [
          {
            name: "Initial Discovery Call & Requirements Gathering",
            description: "Clarify business goals, target audience, and feature requirements with stakeholders",
            estimatedHours: 4,
            priority: "P1",
            subtasks: ["Review client intake brief", "Conduct 60-min discovery session", "Compile meeting notes & project constraints"],
          },
          {
            name: "SOW Scope Definition & Commercial Proposal",
            description: "Assemble deliverable inventory, pricing waterfall, and draft formal Statement of Work",
            estimatedHours: 6,
            priority: "P1",
            subtasks: ["Estimate stage-wise hours with PM", "Calculate pricing waterfall & floor price", "Draft SOW agreement document", "Execute digital client contract"],
          },
        ],
      },
      {
        stageName: "1. Information Architecture & UX Wireframing",
        roleName: "Project Manager",
        hrsPerPerson: 20,
        numPeople: 1,
        hourlyRate: 2000,
        tasks: [
          {
            name: "Sitemap & Page Hierarchy Definition",
            description: "Map navigation tree and user journeys",
            estimatedHours: 8,
            priority: "P1",
            subtasks: ["Define primary & secondary navigation", "Map user conversion funnels", "Validate mobile responsive hierarchy"],
          },
          {
            name: "Low-Fidelity Wireframing (Key User Flows)",
            description: "Structural layout wireframes for all core screens",
            estimatedHours: 12,
            priority: "P2",
            subtasks: ["Homepage wireframe", "Product/Dashboard flow wireframe", "Checkout/Lead capture wireframe"],
          },
        ],
      },
      {
        stageName: "2. Moodboarding & Visual Direction",
        roleName: "Designer",
        hrsPerPerson: 25,
        numPeople: 1,
        hourlyRate: 1500,
        tasks: [
          {
            name: "Art Direction & 2 Visual Moodboard Concepts",
            description: "Curate typography pairings, color systems, and visual tone benchmarks",
            estimatedHours: 15,
            priority: "P2",
            subtasks: ["Curate UI aesthetic references", "Select Google/Custom web typography", "Create 2 distinct moodboard artboards"],
          },
          {
            name: "Client Creative Alignment & Sign-off",
            description: "Present visual directions to client leadership",
            estimatedHours: 10,
            priority: "P1",
            subtasks: ["Conduct client visual review", "Lock preferred aesthetic direction", "Document feedback pins"],
          },
        ],
      },
      {
        stageName: "3. Design System & Component Library",
        roleName: "Designer",
        hrsPerPerson: 40,
        numPeople: 1,
        hourlyRate: 1500,
        tasks: [
          {
            name: "Figma Design Tokens (Color, Typography, Elevation)",
            description: "WCAG AAA accessible semantic design tokens",
            estimatedHours: 16,
            priority: "P1",
            subtasks: ["Setup light/dark semantic color palette", "Configure typographic scale and tracking", "Create 8pt spatial grid & radius tokens"],
          },
          {
            name: "Core UI Component Library (Atoms, Molecules, Organisms)",
            description: "Buttons, form controls, modals, cards, and tables",
            estimatedHours: 24,
            priority: "P1",
            subtasks: ["Button variants & hover/active states", "Input fields & validation error states", "Navigation header & mobile drawer components"],
          },
        ],
      },
      {
        stageName: "4. High-Fidelity UI Screens (Desktop & Mobile)",
        roleName: "Designer",
        hrsPerPerson: 50,
        numPeople: 2,
        hourlyRate: 1500,
        tasks: [
          {
            name: "Desktop High-Fidelity Screens",
            description: "Full production UI design for all responsive desktop views",
            estimatedHours: 50,
            priority: "P1",
            subtasks: ["Hero section & conversion zones", "Feature showcases & interactive cards", "Pricing & testimonial layouts"],
          },
          {
            name: "Mobile & Tablet Adaptive Layouts",
            description: "Touch-optimized layouts for iOS/Android viewport breakpoints",
            estimatedHours: 50,
            priority: "P1",
            subtasks: ["Mobile navigation & drawer menu", "Vertical form stacking & tap target sizing", "Mobile bottom sheet interactions"],
          },
        ],
      },
      {
        stageName: "5. Interactive Prototype & Micro-interactions",
        roleName: "Designer",
        hrsPerPerson: 25,
        numPeople: 1,
        hourlyRate: 1500,
        tasks: [
          {
            name: "Figma Smart Animate Click-Through Prototype",
            description: "Interactive prototype demonstrating page transitions and modal flows",
            estimatedHours: 15,
            priority: "P2",
            subtasks: ["Connect screen link hotspots", "Configure easing curves (cubic-bezier)", "Record interactive prototype walkthrough video"],
          },
          {
            name: "Micro-Animation Specifications",
            description: "Hover states, loader spinners, and scroll reveal timings",
            estimatedHours: 10,
            priority: "P3",
            subtasks: ["Define CSS transition durations", "Document Lottie/Rive asset requirements", "Handoff easing specs to engineering"],
          },
        ],
      },
      {
        stageName: "6. Frontend Web Build & Developer Handoff",
        roleName: "Engineer",
        hrsPerPerson: 60,
        numPeople: 1,
        hourlyRate: 1800,
        tasks: [
          {
            name: "Next.js / Tailwind Architecture & Routing",
            description: "Clean semantic HTML5 structure with responsive CSS",
            estimatedHours: 35,
            priority: "P1",
            subtasks: ["Setup responsive page routes", "Implement design system tokens", "Build interactive UI components"],
          },
          {
            name: "Responsive QA & Cross-Browser Optimization",
            description: "Audit Chrome, Safari, iOS, and Android rendering",
            estimatedHours: 25,
            priority: "P1",
            subtasks: ["Lighthouse A11y & Performance audit", "Cross-browser CSS bug fixes", "Final client staging deploy & DNS hookup"],
          },
        ],
      },
    ],
  },

  // ── 2. BRAND IDENTITY MASTER TEMPLATE ──
  {
    id: "tpl-brand-master",
    name: "Brand Identity & Packaging Master Template",
    serviceType: "BRAND_IDENTITY",
    description: "Complete visual identity system, logo suite, packaging dielines, and brand guidelines manual",
    defaultMarginPct: 25,
    defaultCommissionPct: 5,
    defaultBufferPct: 10,
    stages: [
      {
        stageName: "0. BD Scoping & Brand Discovery (Pre-Project)",
        roleName: "Director",
        hrsPerPerson: 8,
        numPeople: 1,
        hourlyRate: 2500,
        isPreTask: true,
        tasks: [
          {
            name: "Brand Questionnaire & Competitive Audit",
            description: "Analyze market landscape, tone of voice, and brand archetype",
            estimatedHours: 4,
            priority: "P1",
            subtasks: ["Send brand intake questionnaire", "Audit top 5 competitor brands", "Synthesize positioning takeaways"],
          },
          {
            name: "SOW Deliverables Lock & Terms Agreement",
            description: "Define exact packaging SKUs, collateral list, and revision limits",
            estimatedHours: 4,
            priority: "P1",
            subtasks: ["Itemize brand collateral deliverables", "Lock 3-round revision limit", "Sign SOW agreement"],
          },
        ],
      },
      {
        stageName: "1. Brand Strategy & Core Positioning",
        roleName: "Project Manager",
        hrsPerPerson: 15,
        numPeople: 1,
        hourlyRate: 2000,
        tasks: [
          {
            name: "Brand Positioning Statement & Archetype",
            description: "Define mission, vision, brand values, and verbal tone",
            estimatedHours: 8,
            priority: "P1",
            subtasks: ["Draft brand purpose statement", "Establish tone of voice principles", "Define primary brand messaging pillars"],
          },
          {
            name: "Visual Moodboards (3 Aesthetic Directions)",
            description: "Exploration of imagery, typography, and color atmospheres",
            estimatedHours: 7,
            priority: "P2",
            subtasks: ["Curate moodboard directions", "Client alignment presentation", "Lock visual territory"],
          },
        ],
      },
      {
        stageName: "2. Logo Construction & Symbol Suite",
        roleName: "Designer",
        hrsPerPerson: 40,
        numPeople: 1,
        hourlyRate: 1500,
        tasks: [
          {
            name: "Primary & Secondary Logomark Exploration",
            description: "Concept sketches, geometric grid construction, and vector refinement",
            estimatedHours: 25,
            priority: "P1",
            subtasks: ["Ideate 3 distinct logo directions", "Build geometric grid & vector lines", "Test monochrome readability at 16px"],
          },
          {
            name: "Logo Variations & Lockups",
            description: "Horizontal, vertical, monogram icon, and watermark versions",
            estimatedHours: 15,
            priority: "P2",
            subtasks: ["Generate horizontal & vertical lockups", "Create circular avatar/favicon icon", "Establish clear space & minimum size rules"],
          },
        ],
      },
      {
        stageName: "3. Packaging Dielines & CMF Swatches",
        roleName: "Designer",
        hrsPerPerson: 35,
        numPeople: 1,
        hourlyRate: 1500,
        tasks: [
          {
            name: "Packaging Dieline Design & Print Pre-Press",
            description: "Production packaging artwork for boxes, labels, and pouches",
            estimatedHours: 20,
            priority: "P1",
            subtasks: ["Setup 1:1 CAD dieline templates", "Apply Pantone colors & foil-stamp layers", "Prepare print-ready PDF with bleed & trim marks"],
          },
          {
            name: "CMF Material & Finish Specification",
            description: "Specify paper GSM, foil stamping, embossing, and spot UV",
            estimatedHours: 15,
            priority: "P2",
            subtasks: ["Select paper stocks & coatings", "Issue vendor sample PO", "Inspect physical print proofs"],
          },
        ],
      },
      {
        stageName: "4. Brand Guidelines Manual & Handoff",
        roleName: "Designer",
        hrsPerPerson: 20,
        numPeople: 1,
        hourlyRate: 1500,
        tasks: [
          {
            name: "Comprehensive Brand Guidelines PDF (30+ Pages)",
            description: "Complete brand rules book for internal and external stakeholders",
            estimatedHours: 15,
            priority: "P1",
            subtasks: ["Compile logo usage & misuse rules", "Document color formulas (HEX, RGB, CMYK, Pantone)", "Typography hierarchy & layout grids"],
          },
          {
            name: "Final Master Asset Export (SVG, EPS, PNG, PDF)",
            description: "Organized folder structure with all production assets",
            estimatedHours: 5,
            priority: "P1",
            subtasks: ["Batch export vector formats", "Generate high-res social media kit", "Upload to Asset Library & issue handover"],
          },
        ],
      },
    ],
  },

  // ── 3. INDUSTRIAL & PHYSICAL HARDWARE DESIGN MASTER TEMPLATE ──
  {
    id: "tpl-industrial-master",
    name: "Industrial Design & 3D Hardware Prototyping Master Template",
    serviceType: "INDUSTRIAL_DESIGN",
    description: "End-to-end physical product design, SolidWorks CAD, rapid prototyping, CMF, and tooling DFM",
    defaultMarginPct: 25,
    defaultCommissionPct: 5,
    defaultBufferPct: 10,
    stages: [
      {
        stageName: "0. BD Engineering Scoping & Architecture (Pre-Project)",
        roleName: "Director",
        hrsPerPerson: 10,
        numPeople: 1,
        hourlyRate: 2500,
        isPreTask: true,
        tasks: [
          {
            name: "Technical Architecture & Component Enclosure Brief",
            description: "Review PCB dimensions, battery specs, thermal limits, and waterproofing targets",
            estimatedHours: 5,
            priority: "P1",
            subtasks: ["Review internal electronics STEP files", "Establish enclosure volume envelope", "Identify fabrication constraints (Injection vs CNC)"],
          },
          {
            name: "SOW Scope & Prototyping Budget Lock",
            description: "Define prototype sample count, vendor handling, and tooling DFM scope",
            estimatedHours: 5,
            priority: "P1",
            subtasks: ["Itemize prototype milestones", "Calculate vendor PO allowances", "Execute SOW contract"],
          },
        ],
      },
      {
        stageName: "1. Industrial Concept Ideation & Ergonomics",
        roleName: "Designer",
        hrsPerPerson: 30,
        numPeople: 1,
        hourlyRate: 1800,
        tasks: [
          {
            name: "Form Exploration & 3D Sketches",
            description: "Digital sketching exploring form factor, human factors, and aesthetic styling",
            estimatedHours: 18,
            priority: "P1",
            subtasks: ["Sketch 4 distinct form directions", "Evaluate grip ergonomics & button placement", "Render 2D concept presentation boards"],
          },
          {
            name: "Concept Selection & Client Review",
            description: "Present design directions and select winning form for 3D modeling",
            estimatedHours: 12,
            priority: "P1",
            subtasks: ["Conduct client design review", "Lock aesthetic concept", "Document dimensional constraints"],
          },
        ],
      },
      {
        stageName: "2. Parametric & Surface 3D CAD (SolidWorks)",
        roleName: "Designer",
        hrsPerPerson: 50,
        numPeople: 1,
        hourlyRate: 1800,
        tasks: [
          {
            name: "SolidWorks Parametric Surface CAD",
            description: "Class-A surfacing with draft angles, parting lines, and wall thickness",
            estimatedHours: 30,
            priority: "P1",
            subtasks: ["Model outer cosmetic surfaces", "Ensure uniform 2.2mm wall thickness", "Incorporate 1.5° draft angles for tooling"],
          },
          {
            name: "Internal Ribs, Screw Bosses & Snap-Fit Engineering",
            description: "Mechanical fastening and PCB mounting bosses",
            estimatedHours: 20,
            priority: "P1",
            subtasks: ["Design screw bosses & snap-fits", "Check PCB clearance & component collision", "Verify assembly/disassembly serviceability"],
          },
        ],
      },
      {
        stageName: "3. Rapid Prototyping & Physical Fit Validation",
        roleName: "Designer",
        hrsPerPerson: 35,
        numPeople: 1,
        hourlyRate: 1800,
        tasks: [
          {
            name: "SLA / SLS 3D Print Preparation & Vendor PO",
            description: "Generate high-res STL files and issue vendor purchase orders",
            estimatedHours: 15,
            priority: "P1",
            subtasks: ["Export 50-micron STL files", "Issue ProtoLabs vendor PO", "Inspect received prototype casing"],
          },
          {
            name: "Physical Assembly & Tolerance QC Check",
            description: "Fit-test physical PCB, battery, buttons, and optical lenses inside prototype",
            estimatedHours: 20,
            priority: "P1",
            subtasks: ["Assemble hardware prototype", "Test button tactility & travel distance", "Document CAD adjustment list"],
          },
        ],
      },
      {
        stageName: "4. Tooling DFM & 2D Engineering Drawings",
        roleName: "Engineer",
        hrsPerPerson: 40,
        numPeople: 1,
        hourlyRate: 1800,
        tasks: [
          {
            name: "DFM Optimization for Injection Tooling",
            description: "Refine sink marks, gate locations, and ejection pin locations with mould maker",
            estimatedHours: 20,
            priority: "P1",
            subtasks: ["Run Moldflow simulation check", "Optimize core & cavity parting surfaces", "Refine textured EDM finish specifications"],
          },
          {
            name: "Production 2D Drawings & CMF Specification Book",
            description: "Dimensioned 2D drawings with GD&T tolerances and RAL/Pantone color callouts",
            estimatedHours: 20,
            priority: "P1",
            subtasks: ["Generate 2D PDF drawings with ISO tolerances", "Create CMF specification callout sheet", "Package STEP files for manufacturing handoff"],
          },
        ],
      },
    ],
  },
]
