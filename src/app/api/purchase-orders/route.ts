import { NextRequest, NextResponse } from "next/server"
import { requireRole, isUuid } from "@/lib/auth"
import { createPurchaseOrderSchema, validationErrorMessage } from "@/lib/validators"

export async function GET(req: NextRequest) {
  const auth = await requireRole(["DIRECTOR", "PM"])
  if (!auth.ok) return auth.response
  const { supabase } = auth.ctx

  const { searchParams } = new URL(req.url)
  const projectId = searchParams.get("projectId")
  if (projectId && !isUuid(projectId)) {
    return NextResponse.json({ error: "Invalid projectId" }, { status: 400 })
  }

  let query = supabase
    .from("purchase_orders")
    .select("*, projects(name)")
    .order("created_at", { ascending: false })

  if (projectId) query = query.eq("project_id", projectId)

  const { data, error } = await query
  if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  return NextResponse.json(data ?? [])
}

export async function POST(req: NextRequest) {
  const auth = await requireRole(["DIRECTOR", "PM"])
  if (!auth.ok) return auth.response
  const { supabase } = auth.ctx

  const rawBody = await req.json()
  const parsed = createPurchaseOrderSchema.safeParse(rawBody)
  if (!parsed.success) {
    return NextResponse.json({ error: validationErrorMessage(parsed.error) }, { status: 400 })
  }
  const { projectId, vendorName, vendorEmail, vendorPhone, description, category, amount, currency, deliveryDate, items } = parsed.data

  // Auto-generate PO number: PO-YYYYMM-NNNN
  const { count } = await supabase.from("purchase_orders").select("*", { count: "exact", head: true })
  const num = String((count ?? 0) + 1).padStart(4, "0")
  const now = new Date()
  const poNumber = `PO-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}-${num}`

  const { data, error } = await supabase
    .from("purchase_orders")
    .insert({
      id: crypto.randomUUID(),
      project_id: projectId,
      po_number: poNumber,
      vendor_name: vendorName,
      vendor_email: vendorEmail || null,
      vendor_phone: vendorPhone || null,
      description,
      category, // PROTOTYPE | 3D_PRINT | CNC_FABRICATION | CMF_MATERIAL | PRINT_PROOF | TOOLING | OTHER
      amount,
      currency,
      status: "ISSUED", // DRAFT | ISSUED | IN_PRODUCTION | DELIVERED | PAID | CANCELLED
      delivery_date: deliveryDate || null,
      items_json: items,
      created_at: now.toISOString(),
      updated_at: now.toISOString(),
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}
