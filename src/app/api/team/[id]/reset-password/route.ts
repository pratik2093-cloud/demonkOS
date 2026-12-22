import { NextRequest, NextResponse } from "next/server"
import crypto from "crypto"
import { createClient as createAdminClient, type SupabaseClient } from "@supabase/supabase-js"
import { requireRole, isUuid } from "@/lib/auth"
import { checkRateLimit, rateLimitResponse } from "@/lib/rate_limit"

function generateSecurePassword(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%^&*"
  let randomPart = ""
  for (let i = 0; i < 16; i++) {
    randomPart += chars.charAt(crypto.randomInt(0, chars.length))
  }
  return randomPart
}

async function findAuthUser(adminSupabase: SupabaseClient<any, any, any>, supabaseId: string | null, email: string) {
  let page = 1
  const perPage = 200
  while (true) {
    const { data, error } = await adminSupabase.auth.admin.listUsers({ page, perPage })
    if (error || !data?.users?.length) return null
    const match = data.users.find(
      u => (supabaseId && u.id === supabaseId) || u.email?.toLowerCase() === email.toLowerCase()
    )
    if (match) return match
    if (data.users.length < perPage) return null
    page++
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(["DIRECTOR"])
  if (!auth.ok) return auth.response
  const { user } = auth.ctx

  const rl = checkRateLimit(`reset-pw:${user.id}`, 10, 15 * 60 * 1000)
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec)

  const { id } = await params
  if (!id || !isUuid(id)) {
    return NextResponse.json({ error: "Invalid team member ID" }, { status: 400 })
  }

  const body = await req.json().catch(() => ({}))
  const customPassword = typeof body.password === "string" ? body.password.trim() : ""
  const newPassword = customPassword.length >= 12 ? customPassword : generateSecurePassword()

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!supabaseUrl || !serviceKey) {
    return NextResponse.json({ error: "Server auth provisioning is not configured" }, { status: 500 })
  }

  const adminSupabase = createAdminClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  // Find user in public.users without .or() string interpolation
  let { data: targetUser, error: findErr } = await adminSupabase
    .from("users")
    .select("id, name, email, role, supabase_id")
    .eq("id", id)
    .maybeSingle()

  if (!targetUser && !findErr) {
    const res = await adminSupabase
      .from("users")
      .select("id, name, email, role, supabase_id")
      .eq("supabase_id", id)
      .maybeSingle()
    targetUser = res.data
    findErr = res.error
  }

  if (findErr || !targetUser) {
    return NextResponse.json({ error: "Team member not found" }, { status: 404 })
  }

  // Update password in auth.users
  let authUserId = targetUser.supabase_id
  try {
    const existingAuthUser = await findAuthUser(adminSupabase, targetUser.supabase_id, targetUser.email)

    if (existingAuthUser) {
      authUserId = existingAuthUser.id
      await adminSupabase.auth.admin.updateUserById(authUserId, {
        password: newPassword,
        email_confirm: true,
      })
    } else {
      const { data: created, error: cErr } = await adminSupabase.auth.admin.createUser({
        email: targetUser.email,
        password: newPassword,
        email_confirm: true,
        user_metadata: { name: targetUser.name, role: targetUser.role },
      })
      if (cErr) throw cErr
      authUserId = created.user?.id || null
    }

    // Sync supabase_id back to public.users if changed
    if (authUserId && authUserId !== targetUser.supabase_id) {
      await adminSupabase.from("users").update({ supabase_id: authUserId }).eq("id", targetUser.id)
    }

    // Audit log
    await adminSupabase.from("audit_logs").insert({
      id: crypto.randomUUID(),
      user_id: user.id,
      user_email: user.email,
      action: "TEAM_MEMBER_PASSWORD_RESET",
      resource_type: "AUTH_USER",
      resource_id: targetUser.id,
      status: "SUCCESS",
      details_json: { targetUserEmail: targetUser.email, targetUserName: targetUser.name },
      created_at: new Date().toISOString(),
    })

    return NextResponse.json({
      success: true,
      name: targetUser.name,
      email: targetUser.email,
      role: targetUser.role,
      password: newPassword,
      loginUrl: "/auth/login",
    })
  } catch (err: any) {
    console.error("Password reset error:", err)
    return NextResponse.json({ error: `Password update failed: ${err.message}` }, { status: 500 })
  }
}
