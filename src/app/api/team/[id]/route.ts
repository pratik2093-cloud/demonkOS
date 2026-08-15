import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { getMemberProfile, updateMemberProfile } from "@/lib/resources_store"

type Params = Promise<{ id: string }>

export async function GET(_req: NextRequest, { params }: { params: Params }) {
  const { id } = await params
  const profile = getMemberProfile(id)
  if (!profile) return NextResponse.json({ error: "Member not found" }, { status: 404 })
  return NextResponse.json(profile)
}

export async function PATCH(req: NextRequest, { params }: { params: Params }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await req.json()
  const updated = updateMemberProfile(id, body)

  if (!updated) {
    return NextResponse.json({ error: "Member not found" }, { status: 404 })
  }

  // Also sync core fields to Supabase users table if present
  try {
    const dbUpdates: Record<string, any> = { updated_at: new Date().toISOString() }
    if (body.name) dbUpdates.name = body.name
    if (body.role) dbUpdates.role = body.role
    if (body.email) dbUpdates.email = body.email

    await supabase.from("users").update(dbUpdates).eq("id", id)
  } catch (_) {}

  return NextResponse.json(updated, { status: 200 })
}
