import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createClient as createAdminClient } from "@supabase/supabase-js"

function generateSecurePassword(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789"
  let randomPart = ""
  for (let i = 0; i < 4; i++) {
    randomPart += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return `Demonk@${randomPart}!`
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  // Role check: Only DIRECTOR can reset team member passwords
  const { data: currentUser } = await supabase
    .from("users")
    .select("role")
    .or(`supabase_id.eq.${user.id},id.eq.${user.id}`)
    .maybeSingle()

  if (currentUser?.role !== "DIRECTOR") {
    return NextResponse.json({ error: "Forbidden: Only Studio Directors can reset member passwords" }, { status: 403 })
  }

  const body = await req.json().catch(() => ({}))
  const customPassword = body.password?.trim()
  const newPassword = (customPassword && customPassword.length >= 6) ? customPassword : generateSecurePassword()

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://zrinrtobzklsqjcuyjms.supabase.co"
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || ""
  const adminSupabase = createAdminClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  // Find user in public.users
  const { data: targetUser, error: findErr } = await adminSupabase
    .from("users")
    .select("id, name, email, role, supabase_id")
    .or(`id.eq.${id},supabase_id.eq.${id}`)
    .maybeSingle()

  if (findErr || !targetUser) {
    return NextResponse.json({ error: "Team member not found" }, { status: 404 })
  }

  // Update password in auth.users
  let authUserId = targetUser.supabase_id
  try {
    const { data: userList } = await adminSupabase.auth.admin.listUsers()
    const existingAuthUser = userList?.users?.find(
      u => u.id === targetUser.supabase_id || u.email?.toLowerCase() === targetUser.email.toLowerCase()
    )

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
