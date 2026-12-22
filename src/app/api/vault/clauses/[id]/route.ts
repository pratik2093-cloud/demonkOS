import { NextRequest, NextResponse } from "next/server"
import { deleteVaultClause, getVaultClauses } from "@/lib/vault_store"
import { requireAuth, requireRole } from "@/lib/auth"

type Params = Promise<{ id: string }>

export async function DELETE(_req: NextRequest, { params }: { params: Params }) {
  const auth = await requireRole(["DIRECTOR", "PM"])
  if (!auth.ok) return auth.response
  const { id } = await params
  deleteVaultClause(id)
  return NextResponse.json({ success: true })
}

export async function GET(_req: NextRequest, { params }: { params: Params }) {
  const auth = await requireAuth()
  if (!auth.ok) return auth.response
  const { id } = await params
  const clause = getVaultClauses().find(c => c.id === id)
  if (!clause) return NextResponse.json({ error: "Not found" }, { status: 404 })
  return NextResponse.json(clause)
}
