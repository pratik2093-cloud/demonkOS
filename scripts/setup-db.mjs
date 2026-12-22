#!/usr/bin/env node
/**
 * deMONK Studio OS — Full Database Setup Script
 * Runs: schema creation + seed data + admin user creation
 * Usage: node scripts/setup-db.mjs
 */

import { readFileSync } from "fs"
import { resolve, dirname } from "path"
import { fileURLToPath } from "url"
import pkg from "pg"
import { createClient } from "@supabase/supabase-js"

const { Pool } = pkg
const __dirname = dirname(fileURLToPath(import.meta.url))

// ── Load .env.local ───────────────────────────────────────────
function loadEnv() {
  const envPath = resolve(__dirname, "../.env.local")
  const content = readFileSync(envPath, "utf-8")
  return Object.fromEntries(
    content.split("\n")
      .filter(l => l && !l.startsWith("#") && l.includes("="))
      .map(l => {
        const idx = l.indexOf("=")
        return [l.slice(0, idx).trim(), l.slice(idx + 1).trim().replace(/^['"]|['"]$/g, "")]
      })
  )
}

const env = loadEnv()

const SUPABASE_URL       = env.NEXT_PUBLIC_SUPABASE_URL
const SERVICE_ROLE_KEY   = env.SUPABASE_SERVICE_ROLE_KEY
const DIRECT_URL         = env.DIRECT_URL || env.DATABASE_URL

const ADMIN_EMAIL    = "pratik.2093@gmail.com"
const ADMIN_PASSWORD = env.ADMIN_INITIAL_PASSWORD || process.env.ADMIN_INITIAL_PASSWORD
if (!ADMIN_PASSWORD) { console.error("Missing ADMIN_INITIAL_PASSWORD in environment / .env.local"); process.exit(1) }
const ADMIN_NAME     = "Pratik"

if (!SUPABASE_URL || !SERVICE_ROLE_KEY || !DIRECT_URL) {
  console.error("❌  Missing env vars. Check .env.local has:")
  console.error("    NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, DIRECT_URL")
  process.exit(1)
}

// ── Postgres direct connection ────────────────────────────────
const pool = new Pool({
  connectionString: DIRECT_URL,
  ssl: { rejectUnauthorized: false }, // required for Supabase
})

// ── Supabase admin client ─────────────────────────────────────
const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
})

// ── Helpers ───────────────────────────────────────────────────
function step(n, total, msg) {
  console.log(`\n[${n}/${total}] ${msg}`)
}

function ok(msg)  { console.log(`  ✓ ${msg}`) }
function err(msg) { console.error(`  ❌ ${msg}`) }
function info(msg){ console.log(`  ℹ  ${msg}`) }

// ── Main ──────────────────────────────────────────────────────
async function main() {
  console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━")
  console.log("  🚀  deMONK Studio OS — Database Setup")
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━")

  const client = await pool.connect()

  try {
    // ── STEP 1: Create schema ─────────────────────────────────
    step(1, 4, "Creating database schema…")

    const setupSql = readFileSync(resolve(__dirname, "../prisma/setup.sql"), "utf-8")

    // Split on statement boundaries (simple split on ; + newline)
    const statements = setupSql
      .split(/;\s*\n/)
      .map(s => s.trim())
      .filter(s => s && !s.startsWith("--"))

    let created = 0
    let skipped = 0

    for (const stmt of statements) {
      if (!stmt) continue
      try {
        await client.query(stmt)
        created++
      } catch (e) {
        if (e.message.includes("already exists")) {
          skipped++
        } else {
          console.warn(`  ⚠  ${e.message.slice(0, 80)}`)
        }
      }
    }

    ok(`Schema applied — ${created} statements executed, ${skipped} already existed`)

    // ── STEP 2: Seed rate card data ───────────────────────────
    step(2, 4, "Seeding rate card data…")

    // Global hourly rates
    const rates = [
      ["Sales & Marketing",   300, 1],
      ["Project Management",  300, 2],
      ["Design Lead",         400, 3],
      ["Designer (Support)",  350, 4],
      ["Engineer/Developer",  300, 5],
      ["Content Writer",      250, 6],
      ["Photographer",        300, 7],
      ["Video Editor",        350, 8],
    ]

    for (const [role, rate, order] of rates) {
      await client.query(
        `INSERT INTO global_rates (id, role_name, hourly_rate, sort_order, created_at, updated_at)
         VALUES (gen_random_uuid()::text, $1, $2, $3, NOW(), NOW())
         ON CONFLICT (role_name) DO UPDATE SET hourly_rate = EXCLUDED.hourly_rate`,
        [role, rate, order]
      )
    }
    ok("Global rates seeded (8 roles)")

    // Service rate card defaults
    const services = [
      ["WEBSITE_DESIGN",    40, 10, 20],
      ["WEB_APP",           45, 10, 20],
      ["UI_UX_DESIGN",      40, 10, 20],
      ["BRAND_IDENTITY",    40, 10, 20],
      ["COLLATERALS",       30, 10, 20],
      ["INDUSTRIAL_DESIGN", 40, 10, 20],
    ]

    for (const [svc, margin, commission, buffer] of services) {
      await client.query(
        `INSERT INTO rate_cards (id, service_type, role_name, hourly_rate, margin_pct, commission_pct, negotiation_buffer_pct, created_at, updated_at)
         VALUES (gen_random_uuid()::text, $1, 'Design Lead', 400, $2, $3, $4, NOW(), NOW())
         ON CONFLICT (service_type, role_name) DO UPDATE 
           SET margin_pct = EXCLUDED.margin_pct, 
               commission_pct = EXCLUDED.commission_pct,
               negotiation_buffer_pct = EXCLUDED.negotiation_buffer_pct`,
        [svc, margin, commission, buffer]
      )
    }
    ok("Service rate cards seeded (6 service types)")

    // ── STEP 3: Create Supabase Auth user ─────────────────────
    step(3, 4, `Creating admin user: ${ADMIN_EMAIL}`)

    let authUserId

    // Check if user already exists
    const { data: existingList } = await supabase.auth.admin.listUsers()
    const existingUser = existingList?.users?.find(u => u.email === ADMIN_EMAIL)

    if (existingUser) {
      authUserId = existingUser.id
      info("Auth user already exists — using existing UUID")

      // Update password to the temp one
      await supabase.auth.admin.updateUserById(authUserId, {
        password: ADMIN_PASSWORD,
        email_confirm: true,
      })
      ok(`Password updated to temp password`)
    } else {
      const { data: newUser, error: createErr } = await supabase.auth.admin.createUser({
        email: ADMIN_EMAIL,
        password: ADMIN_PASSWORD,
        email_confirm: true,
      })
      if (createErr) {
        err(`Auth user creation failed: ${createErr.message}`)
        process.exit(1)
      }
      authUserId = newUser.user.id
      ok(`Auth user created! UUID: ${authUserId}`)
    }

    // ── STEP 4: Link user to our users table ──────────────────
    step(4, 4, "Linking user to users table as DIRECTOR…")

    await client.query(
      `INSERT INTO users (id, supabase_id, email, name, role, is_active, created_at, updated_at)
       VALUES (gen_random_uuid()::text, $1, $2, $3, 'DIRECTOR', true, NOW(), NOW())
       ON CONFLICT (supabase_id) DO UPDATE 
         SET role = 'DIRECTOR', is_active = true, name = EXCLUDED.name`,
      [authUserId, ADMIN_EMAIL, ADMIN_NAME]
    )
    ok("User linked as DIRECTOR")

  } finally {
    client.release()
    await pool.end()
  }

  // ── Done ──────────────────────────────────────────────────
  console.log(`
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
✅  ALL DONE! deMONK Studio OS is ready.

  🌐  Open:     http://localhost:3000
  📧  Email:    ${ADMIN_EMAIL}
  🔑  Password: ${ADMIN_PASSWORD}
  👤  Role:     DIRECTOR (full access)

  ⚠️  Change password after first login!
     Supabase Dashboard → Auth → Users
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
`)
}

main().catch(e => {
  console.error("\n💥  Setup failed:", e.message)
  if (e.message.includes("connect") || e.message.includes("ECONNREFUSED") || e.message.includes("P1001")) {
    console.error(`
  ⚠️  Could not connect to the database.
  
  Your DIRECT_URL must point to the DIRECT connection, not the pooler.
  
  In Supabase Dashboard:
  → Settings → Database → Connection string
  → Choose "Direct connection" (NOT "Transaction mode")
  → Host should look like: db.[project-ref].supabase.co
  
  Update DIRECT_URL in .env.local then re-run:
  node scripts/setup-db.mjs
`)
  }
  process.exit(1)
})
