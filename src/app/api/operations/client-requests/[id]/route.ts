import { NextResponse } from "next/server"
import { updateClientRequest } from "@/lib/operations_store"

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const updated = updateClientRequest(id, body)
    if (!updated) {
      return NextResponse.json({ error: "Client request not found" }, { status: 404 })
    }
    return NextResponse.json(updated)
  } catch (error) {
    console.error("PATCH Client Request error:", error)
    return NextResponse.json({ error: "Failed to update client request" }, { status: 500 })
  }
}
