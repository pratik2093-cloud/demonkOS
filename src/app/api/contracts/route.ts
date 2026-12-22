import { NextRequest, NextResponse } from "next/server"
import crypto from "crypto"
import { requireRole } from "@/lib/auth"
import { createContractSchema, validationErrorMessage } from "@/lib/validators"

export async function GET(req: NextRequest) {
  const auth = await requireRole(["DIRECTOR", "PM"])
  if (!auth.ok) return auth.response
  const { supabase } = auth.ctx

  const { searchParams } = new URL(req.url)
  const projectId = searchParams.get("projectId")

  let query = supabase
    .from("contracts")
    .select("*, projects(name), clients(name, email, contact_person)")
    .order("created_at", { ascending: false })

  if (projectId) query = query.eq("project_id", projectId)

  const { data, error } = await query
  if (error) return NextResponse.json({ error: "Failed to load contracts" }, { status: 500 })
  return NextResponse.json(data ?? [])
}

export async function POST(req: NextRequest) {
  const auth = await requireRole(["DIRECTOR", "PM"])
  if (!auth.ok) return auth.response
  const { supabase } = auth.ctx

  const rawBody = await req.json()
  const parsed = createContractSchema.safeParse(rawBody)
  if (!parsed.success) {
    return NextResponse.json({ error: validationErrorMessage(parsed.error) }, { status: 400 })
  }
  const { projectId, clientId, contractType, title, totalValue, currency, scopeMarkdown, terms } = parsed.data

  // Auto-generate SOW / Contract Number: SOW-YYYYMM-NNNN
  const { count } = await supabase.from("contracts").select("*", { count: "exact", head: true })
  const num = String((count ?? 0) + 1).padStart(4, "0")
  const now = new Date()
  const contractNumber = `${contractType || "SOW"}-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}-${num}`
  const signingToken = crypto.randomBytes(24).toString("base64url")

  const defaultTerms = `1. INTELLECTUAL PROPERTY & OWNERSHIP
All final deliverables, source design files, and trademarks developed under this SOW shall become the exclusive intellectual property of the Client upon 100% full settlement of all milestone invoices.

2. REVISION POLICY
The quoted price includes up to three (3) iterative feedback rounds per milestone. Additional rounds, major pivots, or out-of-scope requests shall be billed via a formal Change Order.

3. CONFIDENTIALITY & NON-DISCLOSURE
Both parties agree to treat all proprietary business data, CAD geometry, and technical assets as strictly confidential.

4. JURISDICTION & GOVERNING LAW
This agreement shall be governed by the laws of India, with exclusive jurisdiction in the courts of Pune, Maharashtra.`

  const { data, error } = await supabase
    .from("contracts")
    .insert({
      id: crypto.randomUUID(),
      project_id: projectId,
      client_id: clientId || null,
      contract_type: contractType || "SOW", // SOW | MSA | CHANGE_ORDER | NDA
      contract_number: contractNumber,
      title: title.trim(),
      status: "DRAFT", // DRAFT | SENT | VIEWED | SIGNED | SUPERSEDED | CANCELLED
      currency: currency || "INR",
      total_contract_value: Number(totalValue),
      scope_markdown: scopeMarkdown || "",
      terms_and_conditions: terms || defaultTerms,
      signing_token: signingToken,
      created_at: now.toISOString(),
      updated_at: now.toISOString(),
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}
