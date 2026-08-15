import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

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
    const { data: contract, error: cErr } = await supabase
      .from("contracts")
      .update({
        status: "SIGNED",
        signed_at: now,
        updated_at: now,
      })
      .eq("id", id)
      .select()
      .single()

    if (cErr) return NextResponse.json({ error: cErr.message }, { status: 500 })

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

  // Handle status update
  const { data, error } = await supabase
    .from("contracts")
    .update({
      ...(status && { status }),
      updated_at: now,
    })
    .eq("id", id)
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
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
