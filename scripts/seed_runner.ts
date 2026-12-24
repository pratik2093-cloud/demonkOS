import { createClient } from "@supabase/supabase-js"
import * as dotenv from "dotenv"
import * as path from "path"

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") })
dotenv.config({ path: path.resolve(process.cwd(), ".env") })

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseKey) {
  console.error("Missing Supabase credentials in environment (.env.local / .env)")
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseKey)

async function seedData() {
  console.log("🚀 Starting deMONK Studio OS Seed Runner...")

  // 1. Seed Clients
  const clients = [
    { id: "c-01", name: "Moksha Organics", contact_person: "Ananya Deshmukh", email: "ananya@mokshaorganics.in", location: "Mumbai, Maharashtra", industry: "D2C Skincare", relationship_stage: "Active Client", health_score: 94 },
    { id: "c-02", name: "PayStream Finance Inc.", contact_person: "Marcus Vance", email: "marcus@paystream.io", location: "San Francisco, USA", industry: "Fintech & SaaS", relationship_stage: "Active Client", health_score: 98 },
    { id: "c-03", name: "Vayu Robotics", contact_person: "Dr. Siddharth Joshi", email: "sid@vayurobotics.tech", location: "Pune, Maharashtra", industry: "Robotics & CleanTech", relationship_stage: "Active Client", health_score: 88 },
  ]

  for (const c of clients) {
    const { error } = await supabase.from("clients").upsert(c)
    if (error) console.warn("Client seed notice:", error.message)
  }
  console.log("✅ Seeded Clients")

  // 2. Seed Projects
  const projects = [
    { id: "p-01", name: "Moksha Organics Brand & Packaging Suite", client_id: "c-01", service_type: "BRAND_IDENTITY", project_type: "PROJECT", status: "IN_PROGRESS", health: "GREEN", quoted_price: 485000, currency: "INR" },
    { id: "p-02", name: "PayStream B2B Treasury Dashboard & Design System", client_id: "c-02", service_type: "UI_UX_DESIGN", project_type: "PROJECT", status: "IN_PROGRESS", health: "GREEN", quoted_price: 1250000, currency: "USD" },
    { id: "p-03", name: "Vayu Air Quality IoT Monitor Enclosure & Prototyping", client_id: "c-03", service_type: "INDUSTRIAL_DESIGN", project_type: "PROJECT", status: "IN_PROGRESS", health: "YELLOW", quoted_price: 720000, currency: "INR" },
  ]

  for (const p of projects) {
    const { error } = await supabase.from("projects").upsert(p)
    if (error) console.warn("Project seed notice:", error.message)
  }
  console.log("✅ Seeded Projects")

  console.log("\n🎉 Seed script completed successfully!")
  console.log("For full high-volume relational data (stages, tasks, POs, contracts, invoices), execute:")
  console.log("📋 prisma/migrations/20260815_seed_high_volume.sql in Supabase SQL Editor.")
}

seedData().catch(console.error)
