import { createClient } from "@supabase/supabase-js"

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://zrinrtobzklsqjcuyjms.supabase.co"
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpyaW5ydG9iemtsc3FqY3V5am1zIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4MzI1MjA4NywiZXhwIjoyMDk4ODI4MDg3fQ.vEBKH17LHehWNmu3ipjepCM7a05xhpXaH1uQJbIu0iY"

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)

const TABLES = [
  "projects", "clients", "project_stages", "tasks", "subtasks", "microtasks",
  "invoices", "contracts", "contract_signatures", "expenses", "assets",
  "briefs", "rate_cards", "global_rates", "attendance", "leave_requests",
  "audit_logs", "deals", "client_share_tokens", "purchase_orders", "team_members"
]

async function checkTables() {
  console.log("Checking Supabase tables...")
  for (const t of TABLES) {
    const { data, error } = await supabase.from(t).select("id").limit(1)
    if (error) {
      console.log(`  ❌ ${t}: ${error.message}`)
    } else {
      console.log(`  ✅ ${t}: table exists (records: ${data?.length})`)
    }
  }
}

checkTables().catch(console.error)
