#!/usr/bin/env node
/**
 * Step 1: Create Supabase Auth user only (no DB connection needed)
 * This works with just NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY
 */

import { readFileSync } from "fs"
import { resolve, dirname } from "path"
import { fileURLToPath } from "url"
import { createClient } from "@supabase/supabase-js"

const __dirname = dirname(fileURLToPath(import.meta.url))

function loadEnv() {
  const content = readFileSync(resolve(__dirname, "../.env.local"), "utf-8")
  return Object.fromEntries(
    content.split("\n")
      .filter(l => l && !l.startsWith("#") && l.includes("="))
      .map(l => {
        const idx = l.indexOf("=")
        return [l.slice(0, idx).trim(), l.slice(idx + 1).trim()]
      })
  )
}

const env = loadEnv()
const SUPABASE_URL     = env.NEXT_PUBLIC_SUPABASE_URL
const SERVICE_ROLE_KEY = env.SUPABASE_SERVICE_ROLE_KEY
const ADMIN_EMAIL      = "pratik.2093@gmail.com"
const ADMIN_PASSWORD = env.ADMIN_INITIAL_PASSWORD || process.env.ADMIN_INITIAL_PASSWORD
if (!ADMIN_PASSWORD) { console.error("Missing ADMIN_INITIAL_PASSWORD in environment / .env.local"); process.exit(1) }
const ADMIN_NAME       = "Pratik"

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error("❌ Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local")
  process.exit(1)
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
})

async function main() {
  console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━")
  console.log("  Creating Supabase Auth user…")
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━")

  // Check if user exists
  const { data: list } = await supabase.auth.admin.listUsers()
  const existing = list?.users?.find(u => u.email === ADMIN_EMAIL)

  let userId

  if (existing) {
    userId = existing.id
    console.log(`\n  ✓ Auth user already exists`)
    console.log(`    UUID: ${userId}`)

    // Reset password
    const { error: updateErr } = await supabase.auth.admin.updateUserById(userId, {
      password: ADMIN_PASSWORD,
      email_confirm: true,
    })
    if (updateErr) console.log(`  ⚠  Password update: ${updateErr.message}`)
    else console.log(`  ✓ Password set to: ${ADMIN_PASSWORD}`)
  } else {
    const { data, error } = await supabase.auth.admin.createUser({
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
      email_confirm: true,
    })

    if (error) {
      console.error(`\n  ❌ Failed: ${error.message}`)
      process.exit(1)
    }

    userId = data.user.id
    console.log(`\n  ✓ Auth user CREATED`)
    console.log(`    UUID: ${userId}`)
    console.log(`    Email: ${ADMIN_EMAIL}`)
    console.log(`    Password: ${ADMIN_PASSWORD}`)
  }

  console.log(`
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
✅  Auth user ready!

Now run this SQL in Supabase SQL Editor:
→ supabase.com → your project → SQL Editor

──────────────────────────────────────────
-- PASTE THIS IN SUPABASE SQL EDITOR:

INSERT INTO public.users (id, supabase_id, email, name, role, is_active, created_at, updated_at)
VALUES (
  gen_random_uuid()::text,
  '${userId}',
  '${ADMIN_EMAIL}',
  '${ADMIN_NAME}',
  'DIRECTOR',
  true,
  NOW(),
  NOW()
)
ON CONFLICT (supabase_id) DO UPDATE
  SET role = 'DIRECTOR', is_active = true, name = '${ADMIN_NAME}';
──────────────────────────────────────────

(Run setup.sql FIRST if tables don't exist yet)
`)
}

main().catch(e => {
  console.error("❌ Error:", e.message)
  process.exit(1)
})
