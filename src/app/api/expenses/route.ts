import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { SUPPORTED_CURRENCIES, CurrencyCode, convertToINR } from "@/lib/currencies"

export async function GET(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const projectId = searchParams.get("projectId")

  let query = supabase.from("expenses").select("*").order("expense_date", { ascending: false })
  if (projectId) query = query.eq("project_id", projectId)

  const { data, error } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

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

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  
  // Return with currency and receipt metadata for UI
  return NextResponse.json({
    ...data,
    currency: currencyCode,
    raw_amount: rawAmt,
    receipt_url: receiptUrl || null,
    payment_reference: paymentReference || null,
  }, { status: 201 })
}
