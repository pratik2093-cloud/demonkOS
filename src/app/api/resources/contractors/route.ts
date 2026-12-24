import { NextRequest, NextResponse } from "next/server"
import { getContractors, addContractor, deleteContractor, bookContractor, DesignPillar } from "@/lib/resources_store"
import { requireAuth, requireRole } from "@/lib/auth"

export async function GET(_req: NextRequest) {
  const auth = await requireAuth()
  if (!auth.ok) return auth.response
  const contractors = getContractors()
  return NextResponse.json(contractors)
}

export async function POST(req: NextRequest) {
  const auth = await requireRole(["DIRECTOR", "PM"])
  if (!auth.ok) return auth.response
  try {
    const body = await req.json()

    // 1. ADD NEW CONTRACTOR
    if (body.action === "ADD" || (body.name && body.title && body.hourlyRateINR)) {
      const {
        name,
        title,
        location = "Remote",
        hourlyRateINR,
        hourlyRateUSD = Math.round(Number(hourlyRateINR) / 80),
        primaryPillar = "DIGITAL_DESIGN",
        skills = [],
        portfolioUrl = "",
        email = "",
        rating = 5.0,
      } = body

      if (!name?.trim() || !title?.trim() || !hourlyRateINR) {
        return NextResponse.json({ error: "Name, title, and hourly rate are required" }, { status: 400 })
      }

      const created = addContractor({
        name: name.trim(),
        title: title.trim(),
        location: location.trim(),
        hourlyRateINR: Number(hourlyRateINR),
        hourlyRateUSD: Number(hourlyRateUSD),
        primaryPillar: primaryPillar as DesignPillar,
        skills: Array.isArray(skills) ? skills : typeof skills === "string" ? skills.split(",").map(s => s.trim()).filter(Boolean) : [],
        portfolioUrl: portfolioUrl.trim(),
        email: email.trim(),
        availability: "AVAILABLE_NOW",
        rating: Number(rating) || 5.0,
        completedProjectsCount: 0,
      })

      return NextResponse.json(created, { status: 201 })
    }

    // 2. BOOK CONTRACTOR
    const { contractorId, projectId } = body
    if (!contractorId || !projectId) {
      return NextResponse.json({ error: "contractorId and projectId required for booking" }, { status: 400 })
    }

    const updated = bookContractor(contractorId, projectId)
    if (!updated) return NextResponse.json({ error: "Contractor not found" }, { status: 404 })

    return NextResponse.json(updated, { status: 200 })
  } catch (err: any) {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requireRole(["DIRECTOR", "PM"])
  if (!auth.ok) return auth.response
  try {
    const { searchParams } = new URL(req.url)
    const id = searchParams.get("id")
    if (!id) return NextResponse.json({ error: "id query param required" }, { status: 400 })

    const deleted = deleteContractor(id)
    if (!deleted) return NextResponse.json({ error: "Contractor not found" }, { status: 404 })

    return NextResponse.json({ success: true, deletedId: id })
  } catch (err: any) {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
