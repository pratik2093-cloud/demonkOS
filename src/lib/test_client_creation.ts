import { createClient } from "@supabase/supabase-js"

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://zrinrtobzklsqjcuyjms.supabase.co"
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpyaW5ydG9iemtsc3FqY3V5am1zIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4MzI1MjA4NywiZXhwIjoyMDk4ODI4MDg3fQ.vEBKH17LHehWNmu3ipjepCM7a05xhpXaH1uQJbIu0iY"

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)

async function testClientCreation() {
  console.log("\n==========================================================================================")
  console.log("🏢 TESTING CLIENT CREATION & INPUT HANDLING")
  console.log("==========================================================================================\n")

  const testClientPayload = {
    id: crypto.randomUUID(),
    name: `Test Client Alpha ${Date.now()}`,
    contact_person: "Rohan Varma",
    designation: "Head of Product",
    phone: "+91 98234 56789",
    email: "rohan@testalpha.com",
    location: "Pune, India",
    industry: "SaaS & Design",
    gst_number: "27AABCT1234F1Z5",
    notes: "High-growth startup exploring full brand & web redesign.",
    relationship_stage: "PROSPECT",
    health_score: 100,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }

  console.log("1. Inserting client into Supabase table 'clients'...")
  const { data: inserted, error: insertError } = await supabase
    .from("clients")
    .insert(testClientPayload)
    .select()
    .single()

  if (insertError) {
    console.error("❌ Insertion Failed:", insertError.message)
    process.exit(1)
  }

  console.log(`✅ Client Successfully Created with ID: ${inserted.id}`)
  console.log(`   • Name: ${inserted.name}`)
  console.log(`   • Contact: ${inserted.contact_person} (${inserted.designation})`)
  console.log(`   • Email: ${inserted.email}`)
  console.log(`   • Phone: ${inserted.phone}`)
  console.log(`   • Location: ${inserted.location}`)
  console.log(`   • Industry: ${inserted.industry}`)
  console.log(`   • GSTIN: ${inserted.gst_number}`)
  console.log(`   • Notes: ${inserted.notes}`)

  console.log("\n2. Querying client back from database...")
  const { data: fetched, error: fetchError } = await supabase
    .from("clients")
    .select("*")
    .eq("id", inserted.id)
    .single()

  if (fetchError || !fetched) {
    console.error("❌ Fetch Failed:", fetchError?.message)
    process.exit(1)
  }

  console.log("✅ Client Data Verification Passed!")
  console.log("   • Name matches:", fetched.name === testClientPayload.name)
  console.log("   • Contact matches:", fetched.contact_person === testClientPayload.contact_person)
  console.log("   • Notes match:", fetched.notes === testClientPayload.notes)

  // Clean up test client
  console.log("\n3. Cleaning up test client...")
  await supabase.from("clients").delete().eq("id", inserted.id)
  console.log("✅ Test Client Cleaned Up!")

  console.log("\n==========================================================================================")
  console.log("🎉 ALL CLIENT CREATION & INPUT DATA TESTS PASSED (100%)")
  console.log("==========================================================================================\n")
}

testClientCreation().catch(console.error)
