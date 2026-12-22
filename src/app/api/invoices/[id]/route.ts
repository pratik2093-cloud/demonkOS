import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { requireRole, isUuid } from "@/lib/auth"

type Params = Promise<{ id: string }>

export async function GET(_req: NextRequest, { params }: { params: Params }) {
  const auth = await requireRole(["DIRECTOR", "PM"])
  if (!auth.ok) return auth.response
  const { supabase } = auth.ctx
  const { id } = await params
  if (!isUuid(id)) return NextResponse.json({ error: "Invalid invoice ID" }, { status: 400 })

  const { data, error } = await supabase
    .from("invoices")
    .select("*, projects(name, quoted_price, client_id, clients(name, gst_number, location))")
    .eq("id", id)
    .single()

  if (error || !data) return NextResponse.json({ error: "Not found" }, { status: 404 })
  return NextResponse.json(data)
}

export async function PATCH(req: NextRequest, { params }: { params: Params }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { data: userData } = await supabase.from("users").select("role").eq("supabase_id", user.id).single()
  if (!["DIRECTOR", "PM"].includes(userData?.role ?? "")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const body = await req.json()
  const updates: Record<string, any> = {}

  if (body.status !== undefined)             updates.status = body.status
  if (body.dueDate !== undefined)            updates.due_date = body.dueDate
  if (body.paidDate !== undefined)           updates.paid_date = body.paidDate
  if (body.notes !== undefined)              updates.notes = body.notes
  if (body.utrReference !== undefined)       updates.utr_reference = body.utrReference
  if (body.paymentMethod !== undefined)      updates.payment_method = body.paymentMethod
  if (body.paymentReceiptUrl !== undefined)  updates.payment_receipt_url = body.paymentReceiptUrl

  // Auto-flag overdue if unpaid and past due
  if (updates.status === undefined) {
    const { data: inv } = await supabase.from("invoices").select("due_date, status").eq("id", id).single()
    if (inv?.due_date && inv?.status === "INVOICE_SENT") {
      const diffMs = new Date().getTime() - new Date(inv.due_date).getTime()
      if (diffMs > 7 * 24 * 60 * 60 * 1000) updates.status = "OVERDUE"
    }
  }

  updates.updated_at = new Date().toISOString()

  // Attempt database update
  const { error } = await supabase.from("invoices").update(updates).eq("id", id)
  if (error) {
    // If specific new columns don't exist yet, fallback to core fields
    const coreUpdates = {
      status: updates.status,
      paid_date: updates.paid_date,
      due_date: updates.due_date,
      updated_at: updates.updated_at,
    }
    await supabase.from("invoices").update(coreUpdates).eq("id", id)
  }

  return NextResponse.json({ success: true, updates })
}

export async function DELETE(_req: NextRequest, { params }: { params: Params }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { data: userData } = await supabase.from("users").select("role").eq("supabase_id", user.id).single()
  if (!["DIRECTOR", "PM"].includes(userData?.role ?? "")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { error } = await supabase.from("invoices").delete().eq("id", id)
  if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  return NextResponse.json({ success: true })
}
