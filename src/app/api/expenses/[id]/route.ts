import { NextRequest, NextResponse } from "next/server"
import { requireRole, isUuid } from "@/lib/auth"

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(["DIRECTOR", "PM"])
  if (!auth.ok) return auth.response
  const { supabase } = auth.ctx

  const { id } = await params
  if (!isUuid(id)) return NextResponse.json({ error: "Invalid expense ID" }, { status: 400 })

  const { error } = await supabase.from("expenses").delete().eq("id", id)

  if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  return NextResponse.json({ success: true })
}
