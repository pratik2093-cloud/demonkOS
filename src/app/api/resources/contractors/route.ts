import { NextRequest, NextResponse } from "next/server"
import { getContractors, bookContractor } from "@/lib/resources_store"

export async function GET(_req: NextRequest) {
  const contractors = getContractors()
  return NextResponse.json(contractors)
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { contractorId, projectId } = body
    if (!contractorId || !projectId) {
      return NextResponse.json({ error: "contractorId and projectId required" }, { status: 400 })
    }

    const updated = bookContractor(contractorId, projectId)
    if (!updated) return NextResponse.json({ error: "Contractor not found" }, { status: 404 })

    return NextResponse.json(updated, { status: 200 })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
