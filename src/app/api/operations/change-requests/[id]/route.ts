import { NextResponse } from "next/server"
import { updateChangeRequest } from "@/lib/operations_store"
import { requireRole } from "@/lib/auth"

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(["DIRECTOR", "PM"])
  if (!auth.ok) return auth.response
  try {
    const { id } = await params
    const body = await request.json()
    const updated = updateChangeRequest(id, body)
    if (!updated) {
      return NextResponse.json({ error: "Change request not found" }, { status: 404 })
    }
    return NextResponse.json(updated)
  } catch (error) {
    console.error("PATCH Change Request error:", error)
    return NextResponse.json({ error: "Failed to update change request" }, { status: 500 })
  }
}
