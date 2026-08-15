import { createClient } from "@supabase/supabase-js"
import * as dotenv from "dotenv"
import * as path from "path"

dotenv.config({ path: path.resolve(__dirname, "../../.env.local") })

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://zrinrtobzklsqjcuyjms.supabase.co"
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ""

const supabase = createClient(supabaseUrl, supabaseKey)

async function checkNames() {
  const possibleNames = ["leave_requests", "leaves", "attendance_leaves", "time_off"]
  for (const name of possibleNames) {
    const { data, error } = await supabase.from(name).select("*").limit(1)
    if (!error) {
      console.log(`✅ Table '${name}' EXISTS in Supabase!`)
    } else {
      console.log(`❌ Table '${name}': ${error.message}`)
    }
  }
}
checkNames()
