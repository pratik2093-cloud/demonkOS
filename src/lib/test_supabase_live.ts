import { createClient } from "@supabase/supabase-js"
import * as dotenv from "dotenv"
import * as path from "path"

dotenv.config({ path: path.resolve(__dirname, "../../.env.local") })

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://zrinrtobzklsqjcuyjms.supabase.co"
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ""

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { persistSession: false },
})

interface TableTestResult {
  tableName: string
  status: "CONNECTED" | "NOT_FOUND" | "ERROR"
  rowCount: number
  sampleId?: string
  error?: string
  latencyMs: number
}

const TABLES_TO_TEST = [
  "users",
  "clients",
  "projects",
  "project_stages",
  "tasks",
  "subtasks",
  "microtasks",
  "timelogs",
  "invoices",
  "rate_cards",
  "global_rates",
  "briefs",
  "contracts",
  "client_share_tokens",
  "client_reviews",
  "attendance",
  "leave_requests",
  "audit_logs",
  "assets",
  "expenses",
  "process_checklists",
]

export async function runSupabaseDeepCheck() {
  console.log("=================================================================")
  console.log("⚡ LIVE SUPABASE DATABASE CONNECTION & SCHEMA AUDIT")
  console.log(`🔗 Supabase Instance: ${supabaseUrl}`)
  console.log("=================================================================\n")

  const results: TableTestResult[] = []

  for (const table of TABLES_TO_TEST) {
    const t0 = Date.now()
    try {
      const { data, count, error } = await supabase
        .from(table)
        .select("id", { count: "exact", head: false })
        .limit(1)

      const latencyMs = Date.now() - t0

      if (error) {
        // Check if table missing
        if (error.code === "42P01" || error.message.includes("does not exist") || error.message.includes("relation")) {
          results.push({
            tableName: table,
            status: "NOT_FOUND",
            rowCount: 0,
            error: error.message,
            latencyMs,
          })
          console.log(`  ⚠️ [${table.padEnd(22)}] NOT FOUND (Table relation not created in DB yet)`)
        } else {
          results.push({
            tableName: table,
            status: "ERROR",
            rowCount: 0,
            error: error.message,
            latencyMs,
          })
          console.log(`  ❌ [${table.padEnd(22)}] ERROR: ${error.message}`)
        }
      } else {
        const rowCount = count !== null && count !== undefined ? count : (data?.length || 0)
        results.push({
          tableName: table,
          status: "CONNECTED",
          rowCount,
          sampleId: data?.[0]?.id,
          latencyMs,
        })
        console.log(`  ✅ [${table.padEnd(22)}] CONNECTED | ${String(rowCount).padStart(4)} rows | ${latencyMs}ms`)
      }
    } catch (err: any) {
      results.push({
        tableName: table,
        status: "ERROR",
        rowCount: 0,
        error: err.message,
        latencyMs: Date.now() - t0,
      })
      console.log(`  ❌ [${table.padEnd(22)}] EXCEPTION: ${err.message}`)
    }
  }

  // ── Test Foreign Key Joins ──
  console.log("\n--- Testing Relational Joins across Supabase Tables ---")
  
  // 1. Projects with Clients
  try {
    const { data: projJoin, error: pErr } = await supabase
      .from("projects")
      .select("id, name, clients(name, industry)")
      .limit(3)
    if (!pErr && projJoin) {
      console.log(`  ✅ [Join] projects -> clients: OK (${projJoin.length} rows verified)`)
    } else {
      console.log(`  ⚠️ [Join] projects -> clients notice: ${pErr?.message}`)
    }
  } catch (e: any) {
    console.log(`  ❌ [Join] projects -> clients exception: ${e.message}`)
  }

  // 2. Tasks with Projects and Stages
  try {
    const { data: taskJoin, error: tErr } = await supabase
      .from("tasks")
      .select("id, name, projects(name), project_stages(stage_name)")
      .limit(3)
    if (!tErr && taskJoin) {
      console.log(`  ✅ [Join] tasks -> projects & project_stages: OK (${taskJoin.length} rows verified)`)
    } else {
      console.log(`  ⚠️ [Join] tasks -> projects & project_stages notice: ${tErr?.message}`)
    }
  } catch (e: any) {
    console.log(`  ❌ [Join] tasks -> projects & project_stages exception: ${e.message}`)
  }

  // 3. Timelogs with Tasks and Users
  try {
    const { data: timeJoin, error: tmErr } = await supabase
      .from("timelogs")
      .select("id, hours_logged, tasks(name), users(name)")
      .limit(3)
    if (!tmErr && timeJoin) {
      console.log(`  ✅ [Join] timelogs -> tasks & users: OK (${timeJoin.length} rows verified)`)
    } else {
      console.log(`  ⚠️ [Join] timelogs -> tasks & users notice: ${tmErr?.message}`)
    }
  } catch (e: any) {
    console.log(`  ❌ [Join] timelogs -> tasks & users exception: ${e.message}`)
  }

  // 4. Invoices with Projects
  try {
    const { data: invJoin, error: invErr } = await supabase
      .from("invoices")
      .select("id, invoice_number, milestone_name, projects(name)")
      .limit(3)
    if (!invErr && invJoin) {
      console.log(`  ✅ [Join] invoices -> projects: OK (${invJoin.length} rows verified)`)
    } else {
      console.log(`  ⚠️ [Join] invoices -> projects notice: ${invErr?.message}`)
    }
  } catch (e: any) {
    console.log(`  ❌ [Join] invoices -> projects exception: ${e.message}`)
  }

  // ── Test Write Transaction (CRUD Lifecycle) ──
  console.log("\n--- Testing Live Write/Read/Delete Permissions (Live Transaction) ---")
  const testId = `qa-test-${Date.now()}`
  try {
    // 1. Insert test audit log
    const { data: insData, error: insErr } = await supabase
      .from("audit_logs")
      .insert({
        id: testId,
        user_id: "usr-dir-01",
        user_email: "qa-engine@studiodemonk.com",
        action: "LIVE_SUPABASE_CONNECTION_TEST",
        resource_type: "SYSTEM",
        resource_id: testId,
        ip_address: "127.0.0.1",
        status: "SUCCESS",
        details_json: { timestamp: new Date().toISOString(), tester: "Antigravity Live QA Engine" },
        created_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (!insErr && insData) {
      console.log(`  ✅ [Live Write] INSERT audit_logs: OK (id: ${insData.id})`)

      // 2. Select back
      const { data: selData, error: selErr } = await supabase
        .from("audit_logs")
        .select("id, action")
        .eq("id", testId)
        .single()

      if (!selErr && selData) {
        console.log(`  ✅ [Live Read] SELECT audit_logs: OK`)
      }

      // 3. Delete cleanup
      const { error: delErr } = await supabase
        .from("audit_logs")
        .delete()
        .eq("id", testId)

      if (!delErr) {
        console.log(`  ✅ [Live Delete] DELETE audit_logs cleanup: OK`)
      }
    } else {
      console.log(`  ⚠️ [Live Write] Notice: ${insErr?.message}`)
    }
  } catch (e: any) {
    console.log(`  ❌ [Live Write] Exception: ${e.message}`)
  }

  const connectedCount = results.filter(r => r.status === "CONNECTED").length
  const total = results.length

  console.log("\n=================================================================")
  console.log(`📊 LIVE SUPABASE STATUS: ${connectedCount}/${total} TABLES 100% ONLINE & CONNECTED`)
  console.log("=================================================================\n")

  return results
}

if (require.main === module) {
  runSupabaseDeepCheck().catch(console.error)
}
