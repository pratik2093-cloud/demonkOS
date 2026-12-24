import { NextRequest, NextResponse } from "next/server"
import { getMemberProfile, updateMemberProfile } from "@/lib/resources_store"
import { requireAuth } from "@/lib/auth"

type Params = Promise<{ id: string }>
const ALLOWED_ROLES = new Set(["DIRECTOR", "PM", "DESIGNER", "ENGINEER"])

export async function GET(_req: NextRequest, { params }: { params: Params }) {
  const auth = await requireAuth()
  if (!auth.ok) return auth.response
  const { id } = await params
  const profile = getMemberProfile(id)
  if (!profile) return NextResponse.json({ error: "Member not found" }, { status: 404 })
  return NextResponse.json(profile)
}

export async function PATCH(req: NextRequest, { params }: { params: Params }) {
  const auth = await requireAuth()
  if (!auth.ok) return auth.response
  const { supabase, user, appUserId, role: callerRole } = auth.ctx
  const { id } = await params

  const isDirector = callerRole === "DIRECTOR"
  const isSelf = id === appUserId || id === user.id

  if (!isDirector && !isSelf) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const body = await req.json()
  const safeBody: Record<string, any> = {}

  if (typeof body.name === "string" && body.name.trim()) safeBody.name = body.name.trim()
  if (typeof body.avatar_url === "string") safeBody.avatar_url = body.avatar_url
  if (typeof body.title === "string") safeBody.title = body.title
  if (typeof body.bio === "string") safeBody.bio = body.bio
  if (Array.isArray(body.skills)) safeBody.skills = body.skills

  // Only DIRECTOR may change role or email
  if (body.role !== undefined) {
    if (!isDirector) {
      return NextResponse.json({ error: "Forbidden: Only Directors can change roles" }, { status: 403 })
    }
    if (!ALLOWED_ROLES.has(body.role)) {
      return NextResponse.json({ error: "Invalid role" }, { status: 400 })
    }
    safeBody.role = body.role
  }
  if (body.email !== undefined) {
    if (!isDirector) {
      return NextResponse.json({ error: "Forbidden: Only Directors can change email" }, { status: 403 })
    }
    safeBody.email = String(body.email).trim().toLowerCase()
  }

  const updated = updateMemberProfile(id, safeBody)

  // Also sync core allowlisted fields to Supabase users table if present
  try {
    const dbUpdates: Record<string, any> = { updated_at: new Date().toISOString() }
    if (safeBody.name) dbUpdates.name = safeBody.name
    if (safeBody.role) dbUpdates.role = safeBody.role
    if (safeBody.email) dbUpdates.email = safeBody.email
    if (safeBody.avatar_url) dbUpdates.avatar_url = safeBody.avatar_url

    const { error } = await supabase.from("users").update(dbUpdates).eq("id", id)
    if (error && !updated) {
      return NextResponse.json({ error: "Internal server error" }, { status: 500 })
    }
  } catch (_) {
    if (!updated) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 })
    }
  }

  return NextResponse.json(updated ?? { id, ...safeBody }, { status: 200 })
}
