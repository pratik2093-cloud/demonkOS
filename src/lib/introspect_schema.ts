import { createClient } from "@supabase/supabase-js"

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://zrinrtobzklsqjcuyjms.supabase.co"
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpyaW5ydG9iemtsc3FqY3V5am1zIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4MzI1MjA4NywiZXhwIjoyMDk4ODI4MDg3fQ.vEBKH17LHehWNmu3ipjepCM7a05xhpXaH1uQJbIu0iY"

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)

async function introspect() {
  console.log("=== CONTRACTS ===")
  const { data: c } = await supabase.from("contracts").select("*").limit(1)
  console.log("contracts columns:", c ? Object.keys(c[0] || {}) : "none")

  console.log("\n=== BRIEFS ===")
  const { data: b } = await supabase.from("briefs").select("*").limit(1)
  console.log("briefs columns:", b ? Object.keys(b[0] || {}) : "none")

  console.log("\n=== PROJECTS ===")
  const { data: p } = await supabase.from("projects").select("*").limit(1)
  console.log("projects columns:", p ? Object.keys(p[0] || {}) : "none")
}

introspect().catch(console.error)
