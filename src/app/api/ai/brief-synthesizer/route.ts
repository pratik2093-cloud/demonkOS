import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await req.json()
  const { rawText } = body

  if (!rawText || typeof rawText !== "string" || !rawText.trim()) {
    return NextResponse.json({ error: "rawText is required" }, { status: 400 })
  }
  if (rawText.length > 20_000) {
    return NextResponse.json({ error: "rawText exceeds 20,000 character limit" }, { status: 400 })
  }

  const text = rawText.toLowerCase()

  // Intelligent heuristic entity extraction tailored for design studios
  let serviceType = "BRAND_IDENTITY"
  if (text.includes("ui") || text.includes("ux") || text.includes("app") || text.includes("website") || text.includes("dashboard") || text.includes("figma") || text.includes("webflow")) {
    serviceType = "UI_UX_DESIGN"
  } else if (text.includes("cad") || text.includes("3d") || text.includes("hardware") || text.includes("cmf") || text.includes("prototype") || text.includes("cnc") || text.includes("injection") || text.includes("mould") || text.includes("industrial")) {
    serviceType = "INDUSTRIAL_DESIGN"
  }

  // Extract client name if present
  let clientName = ""
  const nameMatch = rawText.match(/(?:client|company|brand|for|project)\s*:\s*([A-Za-z0-9\s&]+)/i)
  if (nameMatch && nameMatch[1]) {
    clientName = nameMatch[1].trim().split("\n")[0]
  }

  // Extract key deliverable keywords
  const deliverables: string[] = []
  if (text.includes("logo") || text.includes("brand guidelines") || text.includes("identity")) deliverables.push("Brand Identity & Style Guide")
  if (text.includes("website") || text.includes("landing page")) deliverables.push("Responsive Website Design")
  if (text.includes("mobile") || text.includes("ios") || text.includes("android")) deliverables.push("Mobile App UI/UX")
  if (text.includes("prototype") || text.includes("3d print") || text.includes("cad")) deliverables.push("3D CAD & Functional Prototype")
  if (text.includes("packaging") || text.includes("box") || text.includes("dieline")) deliverables.push("Packaging & CMF Specification")

  if (deliverables.length === 0) {
    deliverables.push("Complete Design Sprint", "Production Design Assets", "Final Source Files & Handoff")
  }

  // Extract target timeline
  let timelineWeeks = 6
  if (text.includes("rush") || text.includes("asap") || text.includes("2 weeks") || text.includes("fast")) {
    timelineWeeks = 3
  } else if (text.includes("3 months") || text.includes("quarter") || text.includes("hardware")) {
    timelineWeeks = 12
  }

  const synthesized = {
    clientName: clientName || "Prospective Client",
    serviceType,
    industry: text.includes("tech") ? "Tech & SaaS" : text.includes("health") ? "Healthcare & Wellness" : text.includes("hardware") ? "Consumer Electronics" : "Retail & D2C",
    deliverables,
    timelineWeeks,
    summary: rawText.slice(0, 300) + (rawText.length > 300 ? "..." : ""),
    keyObjectives: [
      "Establish market-leading design aesthetics tailored for the target demographic",
      "Deliver production-ready design tokens, CAD/assets, and developer/fabricator specs",
      "Ensure rapid iteration cycles within allocated budget parameters",
    ],
  }

  return NextResponse.json(synthesized)
}
