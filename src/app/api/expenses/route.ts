import { NextRequest, NextResponse } from "next/server"
import { SUPPORTED_CURRENCIES, CurrencyCode, convertToINR } from "@/lib/currencies"
import { requireRole, isUuid } from "@/lib/auth"
import { createExpenseSchema, validationErrorMessage } from "@/lib/validators"

export async function GET(req: NextRequest) {
  const auth = await requireRole(["DIRECTOR", "PM"])
  if (!auth.ok) return auth.response
  const { supabase } = auth.ctx

  const { searchParams } = new URL(req.url)
  const projectId = searchParams.get("projectId")
  if (projectId && !isUuid(projectId)) {
    return NextResponse.json({ error: "Invalid projectId" }, { status: 400 })
  }

  let query = supabase.from("expenses").select("*").order("expense_date", { ascending: false })
  if (projectId) query = query.eq("project_id", projectId)

  const { data, error } = await query
  if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(req: NextRequest) {
  const auth = await requireRole(["DIRECTOR", "PM"])
  if (!auth.ok) return auth.response
  const { supabase } = auth.ctx

  const rawBody = await req.json()
  const parsed = createExpenseSchema.safeParse(rawBody)
  if (!parsed.success) {
    return NextResponse.json({ error: validationErrorMessage(parsed.error) }, { status: 400 })
  }
  const {
    projectId,
    category,
    description,
    vendor,
    amount: rawAmt,
    expenseDate,
    currency,
    receiptUrl,
    paymentReference,
  } = parsed.data

  const currencyCode: CurrencyCode = (currency.toUpperCase() as CurrencyCode) || "INR"
  const fxRate = SUPPORTED_CURRENCIES[currencyCode]?.standardFxRateToINR || 1.0
  const inrAmount = convertToINR(rawAmt, currencyCode, fxRate)

  const now = new Date().toISOString()

  const payload: Record<string, any> = {
    id: crypto.randomUUID(),
    project_id: projectId,
    category,
    description,
    vendor: vendor || null,
    amount: inrAmount, // store normalized INR for financial margins
    expense_date: expenseDate,
    created_at: now,
    updated_at: now,
  }

  const { data, error } = await supabase.from("expenses").insert(payload).select().single()

  if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  
  // Return with currency and receipt metadata for UI
  return NextResponse.json({
    ...data,
    currency: currencyCode,
    raw_amount: rawAmt,
    receipt_url: receiptUrl || null,
    payment_reference: paymentReference || null,
  }, { status: 201 })
}
