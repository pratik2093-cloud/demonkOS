import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { getMemoryDeal, updateMemoryDeal } from "@/lib/deals_store"

export async function PATCH(
  req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const params = await props.params
  const { id } = params
  const supabase = await createClient()

  const body = await req.json()
  const { status, signerName, signerEmail, signerTitle, signatureImage, documentSha256 } = body

  const now = new Date().toISOString()

  // Handle signature submission
  if (signerName && signatureImage) {
    // 1. Try updating Supabase 'contracts' table
    try {
      const { data: contract, error: cErr } = await supabase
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
        // Insert signature audit record
        await supabase.from("contract_signatures").insert({
          id: crypto.randomUUID(),
          contract_id: id,
          signer_name: signerName,
          signer_email: signerEmail || "",
          signer_title: signerTitle || "Authorized Signatory",
          signature_image: signatureImage,
          document_sha256: documentSha256 || crypto.randomUUID(),
          signed_at: now,
        })

        return NextResponse.json(contract)
      }
    } catch (_) {}

    // 2. If it's a deal ID, update Supabase 'deals' table & memory store
    try {
      await supabase
        .from("deals")
        .update({
          deal_stage: "WON_SPAWNED",
          updated_at: now,
        })
        .eq("id", id)
    } catch (_) {}

    // Update memory deal store
    const memDeal = getMemoryDeal(id)
    if (memDeal) {
      updateMemoryDeal(id, {
        deal_stage: "WON_SPAWNED",
      })
    }

    return NextResponse.json({
      id,
      status: "SIGNED",
      signed_at: now,
      signer_name: signerName,
      signer_email: signerEmail,
    })
  }

  // Handle status update
  const { data, error } = await supabase
    .from("contracts")
    .update({
      ...(status && { status }),
      updated_at: now,
    })
    .eq("id", id)
    .select()
    .maybeSingle()

  if (data) return NextResponse.json(data)

  // Fallback update memory deal
  updateMemoryDeal(id, { deal_stage: status as any })
  return NextResponse.json({ id, status: status || "SENT", updated_at: now })
}

export async function DELETE(
  _req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const params = await props.params
  const { id } = params
  const supabase = await createClient()

  const { error } = await supabase.from("contracts").delete().eq("id", id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true })
}
