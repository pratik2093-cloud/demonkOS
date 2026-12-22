import { NextRequest, NextResponse } from "next/server"
import { requireRole, isUuid } from "@/lib/auth"

export async function PATCH(
  req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(["DIRECTOR", "PM"])
  if (!auth.ok) return auth.response
  const { supabase } = auth.ctx
  const { id } = await props.params
  if (!isUuid(id)) return NextResponse.json({ error: "Invalid purchase order ID" }, { status: 400 })

  const body = await req.json()
  const { status, deliveryDate, amount, notes } = body

  const now = new Date().toISOString()

  const { data, error } = await supabase
    .from("purchase_orders")
    .update({
      ...(status && { status }),
      ...(deliveryDate !== undefined && { delivery_date: deliveryDate }),
      ...(amount !== undefined && { amount: Number(amount) }),
      ...(notes !== undefined && { notes }),
      updated_at: now,
    })
    .eq("id", id)
    .select()
    .single()

  if (error) return NextResponse.json({ error: "Failed to update purchase order" }, { status: 500 })
  return NextResponse.json(data)
}

export async function DELETE(
  _req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(["DIRECTOR", "PM"])
  if (!auth.ok) return auth.response
  const { supabase } = auth.ctx
  const { id } = await props.params
  if (!isUuid(id)) return NextResponse.json({ error: "Invalid purchase order ID" }, { status: 400 })

  const { error } = await supabase.from("purchase_orders").delete().eq("id", id)
  if (error) return NextResponse.json({ error: "Failed to delete purchase order" }, { status: 500 })
  return NextResponse.json({ success: true })
}
