import { NextRequest, NextResponse } from "next/server"
import { requireRole, isUuid } from "@/lib/auth"

export async function PATCH(
  req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(["DIRECTOR", "PM"])
  if (!auth.ok) return auth.response
  const { supabase, user, name } = auth.ctx
  const { id } = await props.params
  if (!isUuid(id)) return NextResponse.json({ error: "Invalid leave request ID" }, { status: 400 })

  const body = await req.json()
  const { status } = body // 'APPROVED' | 'REJECTED'

  if (!["APPROVED", "REJECTED", "PENDING"].includes(status)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 })
  }

  const now = new Date().toISOString()

  const { data, error } = await supabase
    .from("leave_requests")
    .update({
      status,
      approved_by: name ?? user.id,
      updated_at: now,
    })
    .eq("id", id)
    .select()
    .single()

  if (error) return NextResponse.json({ error: "Failed to update leave request" }, { status: 500 })
  return NextResponse.json(data)
}
