export interface ColorToken {
  name: string
  key: string
  hex: string
  hsl: string
  usage: string
}

export interface TypographyToken {
  name: string
  fontFamily: string
  fontSize: string
  lineHeight: string
  weight: string
  usage: string
}

export interface LegalClause {
  id: string
  title: string
  category: "IP_RIGHTS" | "PAYMENT_TERMS" | "REVISIONS" | "TERMINATION" | "CONFIDENTIALITY" | "LIABILITY" | "DELIVERY"
  version: string
  content: string
  author: string
  updatedAt: string
  isStandard: boolean
}

export interface BrandAsset {
  id: string
  title: string
  category: "LOGO" | "TYPOGRAPHY" | "COLOR" | "TEMPLATE" | "GUIDELINE"
  description: string
  fileType: string
  assetUrl?: string
  dimensions?: string
}

export interface OperatingHandbook {
  id: string
  title: string
  category: "SPRINT_PROCESS" | "CLIENT_DEMO" | "HANDOFF" | "ESCALATION" | "QA_CHECKLIST"
  summary: string
  estimatedReadTime: string
  sections: Array<{
    heading: string
    content: string
  }>
}

export interface StudioDesignTokens {
  colors: ColorToken[]
  typography: TypographyToken[]
  radii: Array<{ name: string; value: string; usage: string }>
  shadows: Array<{ name: string; value: string; usage: string }>
}

// ─────────────────────────────────────────────────────────────
// BUILT-IN STUDIO DEFAULTS
// ─────────────────────────────────────────────────────────────

export const DEFAULT_DESIGN_TOKENS: StudioDesignTokens = {
  colors: [
    { name: "Brand Primary Amber", key: "--primary", hex: "#f59e0b", hsl: "38 92% 50%", usage: "Hero CTAs, active indicators, highlights" },
    { name: "Brand Primary Dark", key: "--primary-dark", hex: "#d97706", hsl: "38 92% 44%", usage: "Hover states on primary buttons" },
    { name: "Deep Obsidian Canvas", key: "--background", hex: "#020617", hsl: "222.2 84% 4.9%", usage: "Main app container background" },
    { name: "Slate Surface 900", key: "--card", hex: "#0f172a", hsl: "222.2 84% 9.8%", usage: "Card backgrounds and modal overlays" },
    { name: "Slate Surface 800", key: "--card-secondary", hex: "#1e293b", hsl: "217.2 32.6% 17.5%", usage: "Nested sections and table headers" },
    { name: "Emerald Success", key: "--success", hex: "#10b981", hsl: "142 71% 45%", usage: "Paid badges, task completions, positive margins" },
    { name: "Crimson Destructive", key: "--destructive", hex: "#ef4444", hsl: "0 84.2% 60.2%", usage: "Overdue warnings, deletions, critical alerts" },
    { name: "Muted Text Secondary", key: "--muted-foreground", hex: "#94a3b8", hsl: "215.4 16.3% 65.3%", usage: "Subheadings, timestamps, secondary labels" },
  ],
  typography: [
    { name: "Display Hero Title", fontFamily: "var(--font-heading), 'Cabinet Grotesk', sans-serif", fontSize: "36px", lineHeight: "1.15", weight: "800", usage: "Landing hero headings, executive project titles" },
    { name: "H1 Section Header", fontFamily: "var(--font-heading), 'Cabinet Grotesk', sans-serif", fontSize: "24px", lineHeight: "1.25", weight: "700", usage: "Dashboard page titles, major tab headers" },
    { name: "H2 Subheading", fontFamily: "var(--font-heading), 'Cabinet Grotesk', sans-serif", fontSize: "18px", lineHeight: "1.35", weight: "600", usage: "Card titles, modal headings" },
    { name: "Body Regular", fontFamily: "var(--font-sans), 'Geist', sans-serif", fontSize: "14px", lineHeight: "1.5", weight: "400", usage: "General descriptions, table cells, form inputs" },
    { name: "Body Small / Caption", fontFamily: "var(--font-sans), 'Geist', sans-serif", fontSize: "12px", lineHeight: "1.4", weight: "400", usage: "Metadata, timestamps, badges" },
    { name: "Code & Financial Mono", fontFamily: "var(--font-mono), 'JetBrains Mono', monospace", fontSize: "13px", lineHeight: "1.4", weight: "600", usage: "Currency amounts, UTR numbers, SHA-256 hashes" },
  ],
  radii: [
    { name: "Pill / Badge", value: "9999px", usage: "Status badges, category pills" },
    { name: "Card Outer", value: "16px", usage: "Standard dashboard cards, modal containers" },
    { name: "Input & Button", value: "10px", usage: "Form inputs, action buttons, table rows" },
    { name: "Nested Thumbnail", value: "8px", usage: "Inner icons, color swatches, status dots" },
  ],
  shadows: [
    { name: "Subtle Depth", value: "0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)", usage: "Default card resting state" },
    { name: "Glassmorphic Glow", value: "0 10px 25px -5px rgba(0, 0, 0, 0.5), 0 8px 10px -6px rgba(0, 0, 0, 0.5)", usage: "Modal popups, floating quick menus" },
    { name: "Primary Highlight", value: "0 0 20px -2px rgba(245, 158, 11, 0.25)", usage: "Active focus rings, key CTA buttons" },
  ],
}

export const DEFAULT_LEGAL_CLAUSES: LegalClause[] = [
  {
    id: "cl-01",
    title: "Intellectual Property Ownership & Transfer",
    category: "IP_RIGHTS",
    version: "v2.1",
    content: "Upon 100% full settlement of all milestone invoices, deMONK Studio assigns and transfers to Client all worldwide copyright, design rights, and intellectual property in the final delivered visual assets and source design files. Studio reserves the right to showcase non-confidential deliverables in its portfolio.",
    author: "Pratik Jagtap (Studio Director)",
    updatedAt: "2026-08-14",
    isStandard: true,
  },
  {
    id: "cl-02",
    title: "Milestone Payment Schedule & Net-15 Terms",
    category: "PAYMENT_TERMS",
    version: "v1.4",
    content: "Invoices shall be dispatched in accordance with agreed milestone percentages (40% Advance Kickoff, 30% Alpha Review Approval, 30% Final Delivery). Payments are due within fifteen (15) calendar days from receipt. Work on subsequent milestones shall commence upon receipt of prior milestone remittance.",
    author: "Pratik Jagtap (Studio Director)",
    updatedAt: "2026-08-14",
    isStandard: true,
  },
  {
    id: "cl-03",
    title: "Revision Governance & Iteration Cap",
    category: "REVISIONS",
    version: "v3.0",
    content: "Each stage deliverable includes up to three (3) consolidated rounds of feedback and revision. Client feedback must be provided within forty-eight (48) hours of stage demo. Additional design revisions or out-of-scope alterations shall be governed under a separate, written Change Order at studio standard hourly rates.",
    author: "Pratik Jagtap (Studio Director)",
    updatedAt: "2026-08-14",
    isStandard: true,
  },
  {
    id: "cl-04",
    title: "Mutual Confidentiality & Non-Disclosure",
    category: "CONFIDENTIALITY",
    version: "v2.0",
    content: "Both parties agree that all proprietary business data, trade secrets, unreleased hardware drawings, and technical roadmaps exchanged during this engagement shall remain strictly confidential for a period of three (3) years from disclosure.",
    author: "Pratik Jagtap (Studio Director)",
    updatedAt: "2026-08-14",
    isStandard: true,
  },
  {
    id: "cl-05",
    title: "Early Termination & Kill Fee",
    category: "TERMINATION",
    version: "v1.2",
    content: "Either party may terminate this agreement upon fourteen (14) days written notice. In the event of early termination by Client without breach by Studio, Studio shall be compensated for all hours logged and milestone stages completed up to the date of notice, plus a twenty percent (20%) early cancellation fee on remaining contract value.",
    author: "Pratik Jagtap (Studio Director)",
    updatedAt: "2026-08-14",
    isStandard: true,
  },
]

export const DEFAULT_BRAND_ASSETS: BrandAsset[] = [
  {
    id: "ba-01",
    title: "deMONK Studio Primary Vector Logo (Dark BG)",
    category: "LOGO",
    description: "Master SVG mark with amber monogram and pure white wordmark for dark backgrounds.",
    fileType: "SVG / Vector",
    dimensions: "1200 x 320 px",
  },
  {
    id: "ba-02",
    title: "deMONK App Icon Monogram (192 & 512)",
    category: "LOGO",
    description: "Rounded square app icon with radiant amber gradient M-monogram.",
    fileType: "SVG / PNG",
    dimensions: "512 x 512 px",
  },
  {
    id: "ba-03",
    title: "Studio Pitch Deck Keynote & Figma Template",
    category: "TEMPLATE",
    description: "16:9 widescreen presentation slide deck with dark obsidian theme, KPI charts, and team roster layouts.",
    fileType: "Figma / .fig",
    dimensions: "1920 x 1080 px",
  },
  {
    id: "ba-04",
    title: "Cabinet Grotesk & Geist Typography Pairing",
    category: "TYPOGRAPHY",
    description: "Official typography pairing guide: Cabinet Grotesk for bold architectural headings + Geist for functional body copy.",
    fileType: "Font Guide",
  },
]

export const DEFAULT_HANDBOOKS: OperatingHandbook[] = [
  {
    id: "hb-01",
    title: "2-Week Rapid Design Sprint Cadence",
    category: "SPRINT_PROCESS",
    summary: "Standard operating cadence from Sprint Planning on Monday through Thursday Client Demos.",
    estimatedReadTime: "4 min read",
    sections: [
      {
        heading: "1. Sprint Planning & Task Allocation (Monday 10:00 AM)",
        content: "PM and Studio Director review pipeline board, allocate designer hours against rate cards, and confirm weekly deliverable targets in Studio Tasks Kanban.",
      },
      {
        heading: "2. Mid-Sprint Internal QC & Critique (Wednesday 3:00 PM)",
        content: "Internal 30-minute design review where designers share Figma canvases. Director checks contrast, token consistency, and layout hierarchy before client presentation.",
      },
      {
        heading: "3. Weekly Client Live Demo (Thursday 4:00 PM IST)",
        content: "Present live interactive prototype or 3D CAD renders. Record meeting notes and action items directly in Discovery Brief Synthesizer.",
      },
      {
        heading: "4. Asynchronous Client Feedback Window (Friday - Sunday)",
        content: "Client has 48 hours to pin feedback comments directly in shared Figma or review links.",
      },
    ],
  },
  {
    id: "hb-02",
    title: "Engineering & Production Handoff Protocol",
    category: "HANDOFF",
    summary: "Mandatory QA checks before packaging design deliverables for client engineering teams.",
    estimatedReadTime: "3 min read",
    sections: [
      {
        heading: "1. Tokenized Figma Styles",
        content: "All colors, spacing, and typography must reference master studio design tokens. Zero detached raw hex codes.",
      },
      {
        heading: "2. Responsive Breakpoint Validation",
        content: "Screens must include Desktop (1440px), Tablet (768px), and Mobile (375px) auto-layout frames.",
      },
      {
        heading: "3. Industrial Design STEP / IGES Export",
        content: "For physical hardware, verify draft angles, wall thickness, and export watertight STEP / STL CAD models with dimensioned 2D engineering drawings.",
      },
    ],
  },
  {
    id: "hb-03",
    title: "Client Escalation & Emergency Hierarchy",
    category: "ESCALATION",
    summary: "Protocols for handling scope disputes, delayed client feedback, and urgent sprint blockers.",
    estimatedReadTime: "2 min read",
    sections: [
      {
        heading: "Level 1: Milestone Schedule Shift",
        content: "If client feedback is delayed >48 hours, PM pauses the sprint timer and notifies the client of an automatic milestone date extension.",
      },
      {
        heading: "Level 2: Scope Creep Flagging",
        content: "If out-of-scope requests are made during demo calls, PM drafts a formal Change Order with pricing quote before designer commences work.",
      },
      {
        heading: "Level 3: Executive Intervention",
        content: "Direct escalation to Studio Director (Pratik Jagtap) for contract disputes or milestone sign-off delays.",
      },
    ],
  },
]

// ─────────────────────────────────────────────────────────────
// EXPORT FORMAT SERIALIZERS
// ─────────────────────────────────────────────────────────────

export function serializeTokensToCss(tokens: StudioDesignTokens): string {
  const lines: string[] = [":root {"]
  lines.push("  /* Colors */")
  for (const c of tokens.colors) {
    lines.push(`  ${c.key}: ${c.hex}; /* ${c.name} */`)
  }
  lines.push("\n  /* Border Radii */")
  for (const r of tokens.radii) {
    lines.push(`  --radius-${r.name.toLowerCase().replace(/[^a-z0-9]/g, "-")}: ${r.value};`)
  }
  lines.push("}")
  return lines.join("\n")
}

export function serializeTokensToTailwind(tokens: StudioDesignTokens): string {
  const colorObj: Record<string, string> = {}
  for (const c of tokens.colors) {
    const slug = c.name.toLowerCase().replace(/[^a-z0-9]/g, "-")
    colorObj[slug] = c.hex
  }
  return JSON.stringify(
    {
      theme: {
        extend: {
          colors: colorObj,
        },
      },
    },
    null,
    2
  )
}

export function serializeTokensToFigma(tokens: StudioDesignTokens): string {
  const figmaObj: Record<string, any> = {
    color: {},
    typography: {},
    borderRadius: {},
  }
  for (const c of tokens.colors) {
    figmaObj.color[c.name] = { value: c.hex, type: "color" }
  }
  for (const t of tokens.typography) {
    figmaObj.typography[t.name] = {
      fontFamily: { value: t.fontFamily, type: "fontFamilies" },
      fontSize: { value: t.fontSize, type: "fontSizes" },
      fontWeight: { value: t.weight, type: "fontWeights" },
    }
  }
  return JSON.stringify(figmaObj, null, 2)
}

// In-Memory Clauses Store for Reactive Updates
let memoryClauses = [...DEFAULT_LEGAL_CLAUSES]

export function getVaultClauses(): LegalClause[] {
  return memoryClauses
}

export function addVaultClause(clause: Omit<LegalClause, "id" | "updatedAt">): LegalClause {
  const newClause: LegalClause = {
    ...clause,
    id: `cl-${Date.now()}`,
    updatedAt: new Date().toISOString().split("T")[0],
  }
  memoryClauses = [newClause, ...memoryClauses]
  return newClause
}

export function deleteVaultClause(id: string): boolean {
  memoryClauses = memoryClauses.filter(c => c.id !== id)
  return true
}
