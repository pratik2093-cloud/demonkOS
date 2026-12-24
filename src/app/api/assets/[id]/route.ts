import { NextResponse } from "next/server"
import { requireAuth, isUuid } from "@/lib/auth"

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth()
  if (!auth.ok) return auth.response
  const { supabase } = auth.ctx

  const params = await context.params
  const id = params.id

  if (!id || !isUuid(id)) {
    return NextResponse.json({ error: "Invalid asset ID" }, { status: 400 })
  }

  const { error } = await supabase
    .from("assets")
    .delete()
    .eq("id", id)

  if (error) {
    return NextResponse.json({ error: "Failed to delete asset" }, { status: 500 })
  }

  return NextResponse.json({ success: true })
}
