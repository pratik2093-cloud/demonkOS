#!/usr/bin/env node
/**
 * deMONK Studio OS — Admin Setup Script
 * Creates the admin user in Supabase Auth + links to users table
 * Run: node scripts/create-admin.mjs
 */

import { createClient } from "@supabase/supabase-js"
import { readFileSync } from "fs"
import { resolve, dirname } from "path"
import { fileURLToPath } from "url"

const __dirname = dirname(fileURLToPath(import.meta.url))

// Load .env.local manually
const envPath = resolve(__dirname, "../.env.local")
const envContent = readFileSync(envPath, "utf-8")
const env = Object.fromEntries(
  envContent
    .split("\n")
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const idx = l.indexOf("=")
      return [l.slice(0, idx).trim(), l.slice(idx + 1).trim()]
    })
)

const SUPABASE_URL = env.NEXT_PUBLIC_SUPABASE_URL
const SERVICE_ROLE_KEY = env.SUPABASE_SERVICE_ROLE_KEY

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error("❌  Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local")
  process.exit(1)
}

// Admin client (service role bypasses RLS)
const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
})

const ADMIN_EMAIL    = "pratik.2093@gmail.com"
const ADMIN_PASSWORD = env.ADMIN_INITIAL_PASSWORD || process.env.ADMIN_INITIAL_PASSWORD
if (!ADMIN_PASSWORD) { console.error("Missing ADMIN_INITIAL_PASSWORD in environment / .env.local"); process.exit(1) }
const ADMIN_NAME     = "Pratik"
const ADMIN_ROLE     = "DIRECTOR"

async function main() {
  console.log("🚀  deMONK Studio OS — Setup")
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━")

  // ── 1. Create user in Supabase Auth ───────────────────────
  console.log(`\n[1/3] Creating Supabase Auth user: ${ADMIN_EMAIL}`)

  const { data: authData, error: authError } = await supabase.auth.admin.createUser({
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
    email_confirm: true, // mark email as already confirmed
  })

  if (authError) {
    if (authError.message?.includes("already been registered") || authError.message?.includes("already exists")) {
      console.log("  ✓ Auth user already exists — fetching existing user")
      const { data: listData } = await supabase.auth.admin.listUsers()
      const existing = listData?.users?.find((u) => u.email === ADMIN_EMAIL)
      if (existing) {
        await upsertDbUser(existing.id)
        return
      }
    }
    console.error("  ❌ Auth error:", authError.message)
    process.exit(1)
  }

  const authUserId = authData.user.id
  console.log(`  ✓ Auth user created! UUID: ${authUserId}`)

  // ── 2. Insert into users table ─────────────────────────────
  await upsertDbUser(authUserId)
}

async function upsertDbUser(authUserId) {
  console.log(`\n[2/3] Inserting into users table as DIRECTOR…`)

  const { error: dbError } = await supabase
    .from("users")
    .upsert(
      {
            supabase_id: authUserId,
        email: ADMIN_EMAIL,
        name: ADMIN_NAME,
        role: ADMIN_ROLE,
      },
      { onConflict: "supabase_id" }
    )

  if (dbError) {
    console.error("  ❌ DB insert error:", dbError.message)
    console.log("\n  ⚠️  The users table might not exist yet.")
    console.log("  → Run prisma/setup.sql in Supabase SQL Editor first, then re-run this script.")
    process.exit(1)
  }

  console.log("  ✓ User linked to users table as DIRECTOR")

  // ── 3. Summary ─────────────────────────────────────────────
  console.log(`
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
✅  Setup complete!

  🌐  App:      http://localhost:3000
  📧  Email:    ${ADMIN_EMAIL}
  🔑  Password: ${ADMIN_PASSWORD}  ← Change this after first login!
  👤  Role:     DIRECTOR (full access)

  Next steps:
  1. Run: npm run dev
  2. Open: http://localhost:3000/auth/login
  3. Log in with the credentials above
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
`)
}

main().catch((e) => {
  console.error("Fatal:", e)
  process.exit(1)
})
