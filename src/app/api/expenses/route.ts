import { NextRequest, NextResponse } from "next/server"
import { SUPPORTED_CURRENCIES, CurrencyCode, convertToINR } from "@/lib/currencies"
import { requireRole } from "@/lib/auth"

export async function GET(req: NextRequest) {
  const auth = await requireRole(["DIRECTOR", "PM"])
  if (!auth.ok) return auth.response
  const { supabase } = auth.ctx

  const { searchParams } = new URL(req.url)
  const projectId = searchParams.get("projectId")

  let query = supabase.from("expenses").select("*").order("expense_date", { ascending: false })
  if (projectId) query = query.eq("project_id", projectId)

  const { data, error } = await query
  if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(req: NextRequest) {
  const auth = await requireRole(["DIRECTOR", "PM"])
  if (!auth.ok) return auth.response
  const { supabase, user } = auth.ctx

  const body = await req.json()
  const {
    projectId,
    category,
    description,
    vendor,
    amount,
    expenseDate,
    currency = "INR",
    receiptUrl,
    paymentReference,
  } = body
  
  if (!projectId || !category || amount === undefined || amount === null || !expenseDate) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
  }

  const rawAmt = Number(amount)
  const currencyCode: CurrencyCode = (currency.toUpperCase() as CurrencyCode) || "INR"
  const fxRate = SUPPORTED_CURRENCIES[currencyCode]?.standardFxRateToINR || 1.0
  const inrAmount = convertToINR(rawAmt, currencyCode, fxRate)

  const now = new Date().toISOString()

  const payload: Record<string, any> = {
    id: crypto.randomUUID(),
    project_id: projectId,
    category,
    description: description || "",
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
