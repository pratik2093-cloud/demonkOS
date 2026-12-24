import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export type AppRole = "DIRECTOR" | "PM" | "DESIGNER" | "ENGINEER"

export interface AuthenticatedContext {
  supabase: Awaited<ReturnType<typeof createClient>>
  user: { id: string; email?: string | null }
  appUserId: string
  role: AppRole
  name: string
}

/**
 * Verifies the caller has a valid Supabase Auth session via getUser()
 * (re-validates JWT with Supabase Auth server — never trusts cookies alone).
 */
export async function requireAuth(): Promise<
  | { ok: true; ctx: AuthenticatedContext }
  | { ok: false; response: NextResponse }
> {
  const supabase = await createClient()
  const { data: { user }, error } = await supabase.auth.getUser()

  if (error || !user) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    }
  }

  const { data: userData } = await supabase
    .from("users")
    .select("id, role, name")
    .eq("supabase_id", user.id)
    .maybeSingle()

  return {
    ok: true,
    ctx: {
      supabase,
      user: { id: user.id, email: user.email },
      appUserId: userData?.id ?? user.id,
      role: (userData?.role as AppRole) ?? "DESIGNER",
      name: userData?.name ?? user.email ?? "User",
    },
  }
}

/**
 * Verifies the caller is authenticated AND holds one of the allowed roles.
 */
export async function requireRole(allowedRoles: AppRole[]): Promise<
  | { ok: true; ctx: AuthenticatedContext }
  | { ok: false; response: NextResponse }
> {
  const auth = await requireAuth()
  if (!auth.ok) return auth

  if (!allowedRoles.includes(auth.ctx.role)) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    }
  }

  return auth
}

/**
 * Validates that a redirect target is strictly a safe same-origin relative path.
 */
export function getSafeRedirectPath(next: string | null | undefined, origin: string, fallback = "/dashboard"): string {
  if (!next || typeof next !== "string") return fallback
  const trimmed = next.trim()
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) {
    return fallback
  }
  try {
    const resolved = new URL(trimmed, origin)
    if (resolved.origin !== origin) return fallback
    return `${resolved.pathname}${resolved.search}${resolved.hash}`
  } catch {
    return fallback
  }
}

const SAFE_ID_RE = /^[A-Za-z0-9_-]{1,128}$/
const SAFE_TOKEN_RE = /^[A-Za-z0-9_-]{8,128}$/

/**
 * Validates that a record identifier is a safe UUID or seeded TEXT primary key
 * (e.g. "c-01", "p-01", "t-01"), blocking PostgREST filter injection, whitespace,
 * quotes, dots, commas, slashes, and oversized values.
 */
export function isUuid(value: string): boolean {
  return SAFE_ID_RE.test(value)
}

export function isSafeToken(value: string): boolean {
  return SAFE_TOKEN_RE.test(value)
}

/**
 * Validates that a user-supplied URL uses strictly http: or https: scheme.
 */
export function isSafeHttpUrl(rawUrl: string): boolean {
  if (!rawUrl || typeof rawUrl !== "string") return false
  try {
    const parsed = new URL(rawUrl.trim())
    return parsed.protocol === "https:" || parsed.protocol === "http:"
  } catch {
    return false
  }
}
