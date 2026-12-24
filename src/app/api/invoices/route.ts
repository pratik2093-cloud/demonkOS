import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { SUPPORTED_CURRENCIES, CurrencyCode, convertToINR } from "@/lib/currencies"
import { requireRole } from "@/lib/auth"
import { createInvoiceSchema, validationErrorMessage } from "@/lib/validators"

export async function GET(req: NextRequest) {
  const auth = await requireRole(["DIRECTOR", "PM"])
  if (!auth.ok) return auth.response
  const { supabase } = auth.ctx

  const projectId = new URL(req.url).searchParams.get("projectId")
  let query = supabase
    .from("invoices")
    .select("*, projects(name, quoted_price, client_id, clients(name, gst_number, location))")
    .order("created_at")
  if (projectId) query = query.eq("project_id", projectId)

  const { data, error } = await query
  if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { data: userData } = await supabase.from("users").select("role").eq("supabase_id", user.id).single()
  if (!["DIRECTOR", "PM"].includes(userData?.role ?? "")) {
    return NextResponse.json({ error: "Only Director/PM can create invoices" }, { status: 403 })
  }

  const rawBody = await req.json()
  const parsed = createInvoiceSchema.safeParse(rawBody)
  if (!parsed.success) {
    return NextResponse.json({ error: validationErrorMessage(parsed.error) }, { status: 400 })
  }
  const { projectId, milestoneName, amount: amt, isInterState, dueDate, currency = "INR", customFxRate } = parsed.data

  const currencyCode: CurrencyCode = (currency.toUpperCase() as CurrencyCode) || "INR"
  const fxRate = customFxRate || SUPPORTED_CURRENCIES[currencyCode]?.standardFxRateToINR || 1.0
  const inrEquivalent = convertToINR(amt, currencyCode, fxRate)

  // GST calculation (Foreign export is 0% GST / LUT, Domestic INR has 18%)
  const isForeignExport = currencyCode !== "INR"
  const cgst  = isForeignExport ? 0 : (isInterState ? 0 : amt * 0.09)
  const sgst  = isForeignExport ? 0 : (isInterState ? 0 : amt * 0.09)
  const igst  = isForeignExport ? 0 : (isInterState ? amt * 0.18 : 0)
  const total = amt + cgst + sgst + igst

  // Auto-generate invoice number: INV-YYYYMM-NNNN
  const { count } = await supabase.from("invoices").select("*", { count: "exact", head: true })
  const num = String((count ?? 0) + 1).padStart(4, "0")
  const now = new Date()
  const invoiceNumber = `INV-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}-${num}`

  const { data, error } = await supabase.from("invoices").insert({
    id: crypto.randomUUID(),
    project_id: projectId,
    invoice_number: invoiceNumber,
    milestone_name: milestoneName,
    amount: amt,
    cgst: cgst.toFixed(2),
    sgst: sgst.toFixed(2),
    igst: igst.toFixed(2),
    total_amount: total.toFixed(2),
    status: "NOT_INVOICED",
    is_inter_state: isInterState ?? false,
    due_date: dueDate ?? null,
    created_at: now.toISOString(),
    updated_at: now.toISOString(),
  }).select().single()

  if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}
