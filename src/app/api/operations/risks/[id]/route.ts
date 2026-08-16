import { NextResponse } from "next/server"
import { updateProjectRisk } from "@/lib/operations_store"

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const updated = updateProjectRisk(id, body)
    if (!updated) {
      return NextResponse.json({ error: "Risk not found" }, { status: 404 })
    }
    return NextResponse.json(updated)
  } catch (error) {
    console.error("PATCH Project Risk error:", error)
    return NextResponse.json({ error: "Failed to update project risk" }, { status: 500 })
  }
}
