import { NextRequest, NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { getMemoryDeal, updateMemoryDeal } from "@/lib/deals_store"
import { requireRole, isSafeToken } from "@/lib/auth"
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/rate_limit"

export async function PATCH(
  req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const { id } = await props.params
  const body = await req.json()
  const { status, signingToken, signerName, signerEmail, signerTitle, signatureImage, documentSha256 } = body
  const now = new Date().toISOString()

  // Public signature submission path — strictly requires a valid matching signingToken
  if (signerName && signatureImage) {
    const auth = await requireRole(["DIRECTOR", "PM"])
    const hasStudioAuth = auth.ok

    if (!hasStudioAuth) {
      const rl = checkRateLimit(`contract-sign:${getClientIp(req)}:${id}`, 10, 15 * 60 * 1000)
      if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec)
    }

    if (!hasStudioAuth && (!signingToken || typeof signingToken !== "string" || !isSafeToken(signingToken))) {
      return NextResponse.json({ error: "Valid signing token is required" }, { status: 401 })
    }

    const admin = await createAdminClient()

    // 1. Check Supabase 'contracts' table
    let contractQuery = admin
      .from("contracts")
      .select("id, status, signing_token")
      .eq("id", id)

    if (!hasStudioAuth) {
      contractQuery = contractQuery.eq("signing_token", signingToken)
    }

    const { data: existingContract } = await contractQuery.maybeSingle()

    if (existingContract) {
      if (existingContract.status === "SIGNED") {
        return NextResponse.json({ error: "Contract is already signed" }, { status: 409 })
      }

      const { data: contract } = await admin
        .from("contracts")
        .update({
          status: "SIGNED",
          signed_at: now,
          updated_at: now,
        })
        .eq("id", id)
        .select()
        .maybeSingle()

      if (contract) {
        await admin.from("contract_signatures").insert({
          id: crypto.randomUUID(),
          contract_id: id,
          signer_name: String(signerName).trim(),
          signer_email: String(signerEmail || "").trim(),
          signer_title: String(signerTitle || "Authorized Signatory").trim(),
          signature_image: String(signatureImage),
          document_sha256: String(documentSha256 || crypto.randomUUID()),
          signed_at: now,
        })
        return NextResponse.json(contract)
      }
    }

    // 2. Fallback: verify matching signing token in 'deals' table
    const { data: existingDeal } = await admin
      .from("deals")
      .select("id, signing_token")
      .eq("id", id)
      .maybeSingle()

    if (existingDeal && (hasStudioAuth || (signingToken && existingDeal.signing_token === signingToken))) {
      await admin
        .from("deals")
        .update({ deal_stage: "WON_SPAWNED", updated_at: now })
        .eq("id", id)

      return NextResponse.json({
        id,
        status: "SIGNED",
        signed_at: now,
        signer_name: signerName,
        signer_email: signerEmail,
      })
    }

    // 3. Fallback: verify matching signing token in memory deal store
    const memDeal = getMemoryDeal(id)
    if (memDeal && (hasStudioAuth || (signingToken && memDeal.signing_token === signingToken))) {
      updateMemoryDeal(id, { deal_stage: "WON_SPAWNED" })
      return NextResponse.json({
        id,
        status: "SIGNED",
        signed_at: now,
        signer_name: signerName,
        signer_email: signerEmail,
      })
    }

    return NextResponse.json({ error: "Invalid signing token or contract not found" }, { status: 403 })
  }

  // Non-signature status updates strictly require DIRECTOR or PM
  const auth = await requireRole(["DIRECTOR", "PM"])
  if (!auth.ok) return auth.response
  const { supabase } = auth.ctx

  const ALLOWED_STATUSES = new Set(["DRAFT", "SENT", "VIEWED", "SIGNED", "EXPIRED", "CANCELLED"])
  if (!status || !ALLOWED_STATUSES.has(status)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 })
  }

  const { data } = await supabase
    .from("contracts")
    .update({ status, updated_at: now })
    .eq("id", id)
    .select()
    .maybeSingle()

  if (data) return NextResponse.json(data)

  updateMemoryDeal(id, { deal_stage: status as any })
  return NextResponse.json({ id, status, updated_at: now })
}

export async function DELETE(
  _req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(["DIRECTOR", "PM"])
  if (!auth.ok) return auth.response
  const { supabase } = auth.ctx
  const { id } = await props.params

  const { error } = await supabase.from("contracts").delete().eq("id", id)
  if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  return NextResponse.json({ success: true })
}
