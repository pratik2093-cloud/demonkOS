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

export async function GET(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { data: members, error } = await supabase
    .from("users")
    .select("id, name, role, email, avatar_url, supabase_id, created_at")
    .order("name")

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(members)
}

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  // Role check: Only DIRECTOR or PM can add team members
  const { data: currentUser } = await supabase
    .from("users")
    .select("role")
    .or(`supabase_id.eq.${user.id},id.eq.${user.id}`)
    .maybeSingle()

  if (currentUser?.role !== "DIRECTOR" && currentUser?.role !== "PM") {
    return NextResponse.json({ error: "Forbidden: Only Director or PM can add team members" }, { status: 403 })
  }

  const body = await req.json()
  const { name, email, role, password, avatarUrl } = body

  if (!name?.trim() || !email?.trim()) {
    return NextResponse.json({ error: "Name and email are required" }, { status: 400 })
  }

  const cleanEmail = email.trim().toLowerCase()
  const cleanName = name.trim()
  const assignedRole = role || "DESIGNER"
  const finalPassword = (password && password.trim().length >= 6) ? password.trim() : generateSecurePassword()

  // Initialize Supabase Admin Client for Auth User Provisioning
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://zrinrtobzklsqjcuyjms.supabase.co"
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || ""
  const adminSupabase = createAdminClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  let authUserId: string | null = null

  // 1. Provision or update user in Supabase Auth (auth.users)
  try {
    // Check if auth user already exists
    const { data: userList } = await adminSupabase.auth.admin.listUsers()
    const existingAuthUser = userList?.users?.find(u => u.email?.toLowerCase() === cleanEmail)

    if (existingAuthUser) {
      authUserId = existingAuthUser.id
      // Update password & metadata
      await adminSupabase.auth.admin.updateUserById(authUserId, {
        password: finalPassword,
        email_confirm: true,
        user_metadata: { name: cleanName, role: assignedRole },
      })
    } else {
      // Create new Auth user with confirmed email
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

  // 2. Check if user already exists in public.users table
  const { data: existingDbUser } = await adminSupabase
    .from("users")
    .select("id")
    .eq("email", cleanEmail)
    .maybeSingle()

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

    if (uErr) return NextResponse.json({ error: uErr.message }, { status: 500 })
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

    if (iErr) return NextResponse.json({ error: iErr.message }, { status: 500 })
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
