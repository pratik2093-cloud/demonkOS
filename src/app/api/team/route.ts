import { NextRequest, NextResponse } from "next/server"
import crypto from "crypto"
import { createClient as createAdminClient, type SupabaseClient } from "@supabase/supabase-js"
import { requireAuth, requireRole } from "@/lib/auth"
import { createTeamMemberSchema, validationErrorMessage } from "@/lib/validators"
import { checkRateLimit, rateLimitResponse } from "@/lib/rate_limit"

function generateSecurePassword(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%^&*"
  let randomPart = ""
  for (let i = 0; i < 16; i++) {
    randomPart += chars.charAt(crypto.randomInt(0, chars.length))
  }
  return randomPart
}

async function findAuthUserByEmail(adminSupabase: SupabaseClient<any, any, any>, email: string) {
  let page = 1
  const perPage = 200
  while (true) {
    const { data, error } = await adminSupabase.auth.admin.listUsers({ page, perPage })
    if (error || !data?.users?.length) return null
    const match = data.users.find(u => u.email?.toLowerCase() === email)
    if (match) return match
    if (data.users.length < perPage) return null
    page++
  }
}

export async function GET(_req: NextRequest) {
  const auth = await requireAuth()
  if (!auth.ok) return auth.response
  const { supabase } = auth.ctx

  const { data: members, error } = await supabase
    .from("users")
    .select("id, name, role, email, avatar_url, supabase_id, created_at")
    .order("name")

  if (error) return NextResponse.json({ error: "Failed to load team members" }, { status: 500 })
  return NextResponse.json(members)
}

export async function POST(req: NextRequest) {
  const auth = await requireRole(["DIRECTOR", "PM"])
  if (!auth.ok) return auth.response
  const { user, role: callerRole } = auth.ctx

  const rl = checkRateLimit(`team-provision:${user.id}`, 20, 15 * 60 * 1000)
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec)

  const rawBody = await req.json()
  const parsed = createTeamMemberSchema.safeParse(rawBody)
  if (!parsed.success) {
    return NextResponse.json({ error: validationErrorMessage(parsed.error) }, { status: 400 })
  }
  const { name: cleanName, email: cleanEmail, role: assignedRole, password, avatarUrl } = parsed.data

  // Prevent PMs from creating/promoting DIRECTOR accounts
  if (callerRole !== "DIRECTOR" && (assignedRole === "DIRECTOR" || assignedRole === "PM")) {
    return NextResponse.json(
      { error: "Forbidden: Only Directors can assign DIRECTOR or PM roles" },
      { status: 403 }
    )
  }

  const finalPassword = (typeof password === "string" && password.trim().length >= 12)
    ? password.trim()
    : generateSecurePassword()

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!supabaseUrl || !serviceKey) {
    return NextResponse.json({ error: "Server auth provisioning is not configured" }, { status: 500 })
  }

  const adminSupabase = createAdminClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  // Check if user already exists in public.users before mutating Auth credentials
  const { data: existingDbUser } = await adminSupabase
    .from("users")
    .select("id, role")
    .eq("email", cleanEmail)
    .maybeSingle()

  if (existingDbUser && callerRole !== "DIRECTOR" && ["DIRECTOR", "PM"].includes(existingDbUser.role)) {
    return NextResponse.json(
      { error: "Forbidden: Only Directors can modify Director or PM accounts" },
      { status: 403 }
    )
  }

  let authUserId: string | null = null

  // 1. Provision or update user in Supabase Auth (auth.users)
  try {
    const existingAuthUser = await findAuthUserByEmail(adminSupabase, cleanEmail)

    if (existingAuthUser) {
      authUserId = existingAuthUser.id
      await adminSupabase.auth.admin.updateUserById(authUserId, {
        password: finalPassword,
        email_confirm: true,
        user_metadata: { name: cleanName, role: assignedRole },
      })
    } else {
      const { data: createdAuth, error: authErr } = await adminSupabase.auth.admin.createUser({
        email: cleanEmail,
        password: finalPassword,
        email_confirm: true,
        user_metadata: { name: cleanName, role: assignedRole },
      })

      if (authErr) {
        console.error("Supabase auth.admin.createUser error:", authErr)
        return NextResponse.json({ error: `Supabase Auth Error: ${authErr.message}` }, { status: 400 })
      }
      authUserId = createdAuth.user?.id || null
    }
  } catch (err: any) {
    console.error("Auth provisioning exception:", err)
    return NextResponse.json({ error: `Failed to provision authentication account: ${err.message}` }, { status: 500 })
  }

  let finalDbUser: any = null

  if (existingDbUser) {
    const { data: updated, error: uErr } = await adminSupabase
      .from("users")
      .update({
        supabase_id: authUserId || existingDbUser.id,
        name: cleanName,
        role: assignedRole,
        avatar_url: avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(cleanName)}`,
        updated_at: new Date().toISOString(),
        is_active: true,
      })
      .eq("id", existingDbUser.id)
      .select("id, name, role, email, avatar_url, supabase_id, created_at")
      .single()

    if (uErr) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
    finalDbUser = updated
  } else {
    const newUserId = crypto.randomUUID()
    const { data: inserted, error: iErr } = await adminSupabase
      .from("users")
      .insert({
        id: newUserId,
        supabase_id: authUserId || newUserId,
        name: cleanName,
        email: cleanEmail,
        role: assignedRole,
        avatar_url: avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(cleanName)}`,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        is_active: true,
      })
      .select("id, name, role, email, avatar_url, supabase_id, created_at")
      .single()

    if (iErr) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
    finalDbUser = inserted
  }

  // 3. Log Audit Trail
  try {
    await adminSupabase.from("audit_logs").insert({
      id: crypto.randomUUID(),
      user_id: user.id,
      user_email: user.email,
      action: "TEAM_MEMBER_PROVISIONED",
      resource_type: "AUTH_USER",
      resource_id: finalDbUser.id,
      status: "SUCCESS",
      details_json: {
        name: cleanName,
        email: cleanEmail,
        role: assignedRole,
        authUserId,
        passwordGenerated: !password,
      },
      created_at: new Date().toISOString(),
    })
  } catch (_) {}

  return NextResponse.json({
    member: finalDbUser,
    credentials: {
      email: cleanEmail,
      password: finalPassword,
      name: cleanName,
      role: assignedRole,
      loginUrl: "/auth/login",
    },
  }, { status: 201 })
}
