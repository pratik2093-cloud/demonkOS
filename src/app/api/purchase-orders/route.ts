import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const projectId = searchParams.get("projectId")

  let query = supabase
    .from("purchase_orders")
    .select("*, projects(name)")
    .order("created_at", { ascending: false })

  if (projectId) query = query.eq("project_id", projectId)

  const { data, error } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data ?? [])
}

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await req.json()
  const { projectId, vendorName, vendorEmail, vendorPhone, description, category, amount, currency, deliveryDate, items } = body

  if (!projectId || !vendorName?.trim() || !amount) {
    return NextResponse.json({ error: "projectId, vendorName and amount required" }, { status: 400 })
  }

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
      vendor_name: vendorName.trim(),
      vendor_email: vendorEmail || null,
      vendor_phone: vendorPhone || null,
      description: description || "",
      category: category || "PROTOTYPE", // PROTOTYPE | 3D_PRINT | CNC_FABRICATION | CMF_MATERIAL | PRINT_PROOF | TOOLING | OTHER
      amount: Number(amount),
      currency: currency || "INR",
      status: "ISSUED", // DRAFT | ISSUED | IN_PRODUCTION | DELIVERED | PAID | CANCELLED
      delivery_date: deliveryDate || null,
      items_json: items || [],
      created_at: now.toISOString(),
      updated_at: now.toISOString(),
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}
