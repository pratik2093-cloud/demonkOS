import { createClient } from "@supabase/supabase-js"
import { MASTER_TEMPLATES, getMonkBlueprintForService } from "./templates"

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://zrinrtobzklsqjcuyjms.supabase.co"
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpyaW5ydG9iemtsc3FqY3V5am1zIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4MzI1MjA4NywiZXhwIjoyMDk4ODI4MDg3fQ.vEBKH17LHehWNmu3ipjepCM7a05xhpXaH1uQJbIu0iY"

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

async function testMonkProjectIsolationAndBlueprints() {
  console.log("==========================================================================================")
  console.log("🧪 TESTING deMONK M.O.N.K. PROCESS & MULTI-PROJECT ISOLATION PER CLIENT")
  console.log("==========================================================================================")

  const timestamp = Date.now()
  const testClientId = crypto.randomUUID()
  const projectIds: string[] = []

  try {
    // 1. Create a client that will have 3 distinct projects
    const { data: client, error: cErr } = await supabase
      .from("clients")
      .insert({
        id: testClientId,
        name: `Aether Dynamics Corp (${timestamp})`,
        contact_person: "Dr. Vikram Sarabhai",
        email: `vikram_${timestamp}@aetherdynamics.test`,
        industry: "Robotics & Defense Technology",
      })
      .select()
      .single()

    if (cErr || !client) throw new Error(`Failed to create test client: ${cErr?.message}`)
    console.log(`✅ Test Client Created: "${client.name}" (ID: ${client.id})`)

    // 2. Discipline 1: PRODUCT DESIGN PROJECT
    console.log("\n--- Creating Project 1: Product Design M.O.N.K. ---")
    const p1Id = crypto.randomUUID()
    projectIds.push(p1Id)
    const p1Blueprint = getMonkBlueprintForService("INDUSTRIAL_DESIGN")

    const { data: p1 } = await supabase.from("projects").insert({
      id: p1Id,
      name: `Aether Drone Hardware & Enclosure (${timestamp})`,
      client_id: client.id,
      service_type: "INDUSTRIAL_DESIGN",
      status: "DISCOVERY",
      quoted_price: 550000,
    }).select().single()

    // Seed M.O.N.K. Stages and Tasks
    const p1StageIds: string[] = []
    for (let i = 0; i < p1Blueprint.stages.length; i++) {
      const s = p1Blueprint.stages[i]
      const sId = crypto.randomUUID()
      p1StageIds.push(sId)
      await supabase.from("project_stages").insert({
        id: sId,
        project_id: p1Id,
        stage_name: s.stageName,
        role_name: s.roleName,
        hrs_per_person: s.hrsPerPerson,
        num_people: s.numPeople,
        hourly_rate: s.hourlyRate,
        sort_order: i,
        progress: 0,
      })
      for (const t of s.tasks) {
        const tId = crypto.randomUUID()
        await supabase.from("tasks").insert({
          id: tId,
          project_id: p1Id,
          stage_id: sId,
          name: t.name,
          status: "TODO",
          priority: t.priority,
          estimated_hours: t.estimatedHours,
        })
      }
    }

    // 3. Discipline 2: DIGITAL DESIGN PROJECT
    console.log("--- Creating Project 2: Digital Design M.O.N.K. ---")
    const p2Id = crypto.randomUUID()
    projectIds.push(p2Id)
    const p2Blueprint = getMonkBlueprintForService("WEBSITE_DESIGN")

    const { data: p2 } = await supabase.from("projects").insert({
      id: p2Id,
      name: `Aether Cloud Telemetry Dashboard (${timestamp})`,
      client_id: client.id,
      service_type: "WEBSITE_DESIGN",
      status: "DISCOVERY",
      quoted_price: 480000,
    }).select().single()

    for (let i = 0; i < p2Blueprint.stages.length; i++) {
      const s = p2Blueprint.stages[i]
      const sId = crypto.randomUUID()
      await supabase.from("project_stages").insert({
        id: sId,
        project_id: p2Id,
        stage_name: s.stageName,
        role_name: s.roleName,
        hrs_per_person: s.hrsPerPerson,
        num_people: s.numPeople,
        hourly_rate: s.hourlyRate,
        sort_order: i,
        progress: 0,
      })
      for (const t of s.tasks) {
        const tId = crypto.randomUUID()
        await supabase.from("tasks").insert({
          id: tId,
          project_id: p2Id,
          stage_id: sId,
          name: t.name,
          status: "TODO",
          priority: t.priority,
          estimated_hours: t.estimatedHours,
        })
      }
    }

    // 4. Discipline 3: BRAND DESIGN PROJECT
    console.log("--- Creating Project 3: Brand Design M.O.N.K. ---")
    const p3Id = crypto.randomUUID()
    projectIds.push(p3Id)
    const p3Blueprint = getMonkBlueprintForService("BRAND_IDENTITY")

    const { data: p3 } = await supabase.from("projects").insert({
      id: p3Id,
      name: `Aether Corporate Brand Identity & Packaging (${timestamp})`,
      client_id: client.id,
      service_type: "BRAND_IDENTITY",
      status: "DISCOVERY",
      quoted_price: 360000,
    }).select().single()

    for (let i = 0; i < p3Blueprint.stages.length; i++) {
      const s = p3Blueprint.stages[i]
      const sId = crypto.randomUUID()
      await supabase.from("project_stages").insert({
        id: sId,
        project_id: p3Id,
        stage_name: s.stageName,
        role_name: s.roleName,
        hrs_per_person: s.hrsPerPerson,
        num_people: s.numPeople,
        hourly_rate: s.hourlyRate,
        sort_order: i,
        progress: 0,
      })
      for (const t of s.tasks) {
        const tId = crypto.randomUUID()
        await supabase.from("tasks").insert({
          id: tId,
          project_id: p3Id,
          stage_id: sId,
          name: t.name,
          status: "TODO",
          priority: t.priority,
          estimated_hours: t.estimatedHours,
        })
      }
    }

    // 5. Verification of Multi-Project Isolation & Distinct Non-Repetitive Tasks
    console.log("\n5. Verifying Multi-Project Isolation & Non-Repetitive Task Sets...")
    const [
      { data: p1Tasks },
      { data: p2Tasks },
      { data: p3Tasks },
    ] = await Promise.all([
      supabase.from("tasks").select("name").eq("project_id", p1Id),
      supabase.from("tasks").select("name").eq("project_id", p2Id),
      supabase.from("tasks").select("name").eq("project_id", p3Id),
    ])

    console.log(`   Project 1 (Product Design) Tasks Count: ${p1Tasks?.length}`)
    console.log(`   Project 2 (Digital Design) Tasks Count: ${p2Tasks?.length}`)
    console.log(`   Project 3 (Brand Design)   Tasks Count: ${p3Tasks?.length}`)

    // Check that there is zero overlap between Product CAD tasks, Digital UX tasks, and Brand Naming tasks
    const p1Names = new Set((p1Tasks || []).map(t => t.name))
    const p2Names = new Set((p2Tasks || []).map(t => t.name))
    const p3Names = new Set((p3Tasks || []).map(t => t.name))

    let overlapCount = 0
    for (const name of p1Names) {
      if (p2Names.has(name) || p3Names.has(name)) overlapCount++
    }
    for (const name of p2Names) {
      if (p3Names.has(name)) overlapCount++
    }

    if (overlapCount > 0) {
      throw new Error(`Found ${overlapCount} overlapping repetitive task names across distinct project disciplines!`)
    }
    console.log("✅ Zero task overlap across Product, Digital, and Brand projects (100% Isolated & Specialized)")

    // 6. Cleanup test records
    console.log("\n6. Cleaning up temporary test projects & client...")
    for (const pid of projectIds) {
      await supabase.from("tasks").delete().eq("project_id", pid)
      await supabase.from("project_stages").delete().eq("project_id", pid)
      await supabase.from("projects").delete().eq("id", pid)
    }
    await supabase.from("clients").delete().eq("id", testClientId)
    console.log("🧹 Test projects and client cleaned up cleanly.")

    console.log("\n==========================================================================================")
    console.log("🎉 M.O.N.K. MULTI-PROJECT ISOLATION TEST: 100% PASS")
    console.log("==========================================================================================\n")
  } catch (err: any) {
    console.error("❌ M.O.N.K. Project Isolation Test Failed:", err)
    process.exit(1)
  }
}

testMonkProjectIsolationAndBlueprints()
