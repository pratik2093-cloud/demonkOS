import { NextRequest, NextResponse } from "next/server"
import { getVaultClauses, addVaultClause } from "@/lib/vault_store"
import { requireAuth, requireRole } from "@/lib/auth"

export async function GET(req: NextRequest) {
  const auth = await requireAuth()
  if (!auth.ok) return auth.response
  const category = new URL(req.url).searchParams.get("category")
  const clauses = getVaultClauses()
  if (category && category !== "ALL") {
    return NextResponse.json(clauses.filter(c => c.category === category))
  }
  return NextResponse.json(clauses)
}

export async function POST(req: NextRequest) {
  const auth = await requireRole(["DIRECTOR", "PM"])
  if (!auth.ok) return auth.response
  try {
    const body = await req.json()
    const { title, category, version, content, author, isStandard } = body

    if (!title || !content) {
      return NextResponse.json({ error: "Title and content required" }, { status: 400 })
    }

    const created = addVaultClause({
      title,
      category: category || "IP_RIGHTS",
      version: version || "v1.0",
      content,
      author: author || "Studio Member",
      isStandard: isStandard ?? false,
    })

    return NextResponse.json(created, { status: 201 })
  } catch (err: any) {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
