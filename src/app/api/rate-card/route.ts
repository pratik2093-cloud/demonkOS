import { NextRequest, NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { requireAuth, requireRole } from "@/lib/auth"

const GLOBAL_ALLOWED_FIELDS = ["role_name", "hourly_rate", "sort_order"] as const
const SERVICE_ALLOWED_FIELDS = [
  "role_name",
  "hourly_rate",
  "margin_pct",
  "commission_pct",
  "negotiation_buffer_pct",
  "is_default",
] as const

function pickFields(source: Record<string, any>, allowed: readonly string[]) {
  const out: Record<string, any> = {}
  for (const key of allowed) {
    if (source[key] !== undefined) out[key] = source[key]
  }
  return out
}

export async function GET() {
  const auth = await requireAuth()
  if (!auth.ok) return auth.response
  const { supabase } = auth.ctx

  const [{ data: globalRates }, { data: serviceRates }] = await Promise.all([
    supabase.from("global_rates").select("*").order("sort_order"),
    supabase.from("rate_cards").select("*").order("service_type"),
  ])

  return NextResponse.json({ globalRates: globalRates ?? [], serviceRates: serviceRates ?? [] })
}

export async function PATCH(req: NextRequest) {
  const auth = await requireRole(["DIRECTOR"])
  if (!auth.ok) return auth.response

  const body = await req.json()
  const { type, id, updates } = body

  if (!id || !updates || typeof updates !== "object") {
    return NextResponse.json({ error: "id and updates object required" }, { status: 400 })
  }

  const admin = await createAdminClient()

  if (type === "global") {
    const safeUpdates = pickFields(updates, GLOBAL_ALLOWED_FIELDS)
    if (Object.keys(safeUpdates).length === 0) {
      return NextResponse.json({ error: "No valid fields to update" }, { status: 400 })
    }
    safeUpdates.updated_at = new Date().toISOString()
    const { error } = await admin.from("global_rates").update(safeUpdates).eq("id", id)
    if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  } else if (type === "service") {
    const safeUpdates = pickFields(updates, SERVICE_ALLOWED_FIELDS)
    if (Object.keys(safeUpdates).length === 0) {
      return NextResponse.json({ error: "No valid fields to update" }, { status: 400 })
    }
    safeUpdates.updated_at = new Date().toISOString()
    const { error } = await admin.from("rate_cards").update(safeUpdates).eq("id", id)
    if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  } else {
    return NextResponse.json({ error: "Invalid type" }, { status: 400 })
  }

  return NextResponse.json({ success: true })
}
