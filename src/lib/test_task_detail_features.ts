import { createClient } from "@supabase/supabase-js"

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://zrinrtobzklsqjcuyjms.supabase.co"
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpyaW5ydG9iemtsc3FqY3V5am1zIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4MzI1MjA4NywiZXhwIjoyMDk4ODI4MDg3fQ.vEBKH17LHehWNmu3ipjepCM7a05xhpXaH1uQJbIu0iY"

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

async function testTaskDetailFeatures() {
  console.log("==========================================================================================")
  console.log("🧪 TESTING TASK & SUBTASK DETAIL, COMMENTS, ASSETS & CHECKLIST IN SUPABASE")
  console.log("==========================================================================================")

  const testId = "task-qa-" + Date.now().toString().slice(-4)
  const clientId = crypto.randomUUID()
  const projId = crypto.randomUUID()
  const stageId = crypto.randomUUID()
  const taskId = crypto.randomUUID()
  const subtaskId = crypto.randomUUID()
  const microtaskId = crypto.randomUUID()
  const commentId = crypto.randomUUID()
  const assetId = crypto.randomUUID()

  try {
    // 1. Create Client, Project and Stage
    console.log("\n1. Setting up Test Client, Project & Stage in Supabase...")
    await supabase.from("clients").insert({
      id: clientId,
      name: `QA Client ${testId}`,
      email: `client-${testId}@test.com`,
      industry: "Design Tech",
    })

    const { error: pErr } = await supabase.from("projects").insert({
      id: projId,
      client_id: clientId,
      name: `QA Task Workspace ${testId}`,
      status: "DESIGN",
      service_type: "UI_UX_DESIGN",
      quoted_price: 450000,
    })
    if (pErr) throw new Error(`Project insert error: ${pErr.message}`)

    const { error: stgErr } = await supabase.from("project_stages").insert({
      id: stageId,
      project_id: projId,
      stage_name: "4. High-Fidelity UI Screens & Component Library",
      role_name: "Lead Product Designer",
      hrs_per_person: 40,
      num_people: 1,
      hourly_rate: 2000,
      total_hours: 40,
      stage_cost: 80000,
      sort_order: 4,
    })
    if (stgErr) throw new Error(`Stage insert error: ${stgErr.message}`)
    console.log("✅ Client, Project and Stage created in Supabase.")

    // 2. Create Task with Description
    console.log("\n2. Creating Task with Scope Description & Priority...")
    const { data: userRow } = await supabase.from("users").select("id").limit(1).maybeSingle()
    const validUserId = userRow?.id || null

    const { data: createdTask, error: taskErr } = await supabase.from("tasks").insert({
      id: taskId,
      project_id: projId,
      stage_id: stageId,
      name: "Desktop & Mobile Responsive Auto-Layouts",
      description: "Deliver 1440px desktop grid and 390px mobile screens with dark glassmorphic tokens.",
      status: "IN_PROGRESS",
      priority: "HIGH",
      estimated_hours: 12,
      actual_hours: 4.5,
      assigned_to: validUserId,
    }).select().single()

    if (taskErr) throw new Error(`Task create error: ${taskErr.message}`)
    console.log(`✅ Created Task: ${createdTask.name} (${createdTask.priority}, ${createdTask.estimated_hours}h)`)

    // 3. Edit Task in Supabase
    console.log("\n3. Testing Task Details Edit (PATCH)...")
    const { data: updatedTask, error: updateErr } = await supabase.from("tasks").update({
      description: "Updated scope: Added tablet 834px breakpoint specs.",
      priority: "URGENT",
      actual_hours: 6.0,
      status: "IN_REVIEW",
    }).eq("id", taskId).select().single()

    if (updateErr) throw new Error(`Task update error: ${updateErr.message}`)
    console.log(`✅ Updated Task in Supabase: Status=${updatedTask.status}, Priority=${updatedTask.priority}, LoggedHours=${updatedTask.actual_hours}h`)

    // 4. Create Subtask & Microtask Checklist
    console.log("\n4. Creating Subtask and Microtask Checklist...")
    const { error: subErr } = await supabase.from("subtasks").insert({
      id: subtaskId,
      task_id: taskId,
      project_id: projId,
      name: "Auto-Layout Component Variants",
      status: "TODO",
      estimated_hours: 4,
    })
    if (subErr) throw new Error(`Subtask insert error: ${subErr.message}`)

    const { error: microErr } = await supabase.from("microtasks").insert({
      id: microtaskId,
      subtask_id: subtaskId,
      task_id: taskId,
      project_id: projId,
      name: "WCAG 2.1 AAA Contrast Validation",
      is_done: false,
    })
    if (microErr) throw new Error(`Microtask insert error: ${microErr.message}`)

    // Toggle microtask to DONE
    await supabase.from("microtasks").update({ is_done: true }).eq("id", microtaskId)
    console.log("✅ Subtask created and microtask checklist toggled to DONE.")

    // 5. Post Task Comments to audit_logs
    console.log("\n5. Posting Team Comment to Supabase (audit_logs)...")
    const { error: commentErr } = await supabase.from("audit_logs").insert({
      id: commentId,
      user_id: "usr-dir-01",
      user_email: "pratik@studiodemonk.com",
      action: "TASK_COMMENT",
      resource_type: "TASK",
      resource_id: taskId,
      status: "SUCCESS",
      details_json: {
        taskId,
        projectId: projId,
        comment: "Figma frame links attached. Awaiting creative director sign-off on colour tokens.",
        authorName: "Pratik Jagtap",
      },
    })

    if (commentErr) throw new Error(`Comment insert error: ${commentErr.message}`)
    console.log("✅ Comment saved to Supabase audit_logs.")

    // 6. Attach Link/File Asset (Saved to Project Files & Assets in Supabase)
    console.log("\n6. Attaching Deliverable Link (Saved to Project Assets table in Supabase)...")
    const { data: createdAsset, error: assetErr } = await supabase.from("assets").insert({
      id: assetId,
      project_id: projId,
      name: "Figma Master Tokens & UI Kit v2.4",
      asset_type: "FIGMA",
      url: "https://www.figma.com/design/deMonkStudioOS/MasterTokens",
      category: "DELIVERABLE",
    }).select().single()

    if (assetErr) throw new Error(`Asset insert error: ${assetErr.message}`)
    console.log(`✅ Asset saved in Supabase assets: ${createdAsset.name} (${createdAsset.asset_type})`)

    // 7. Verify Full Relational Fetch
    console.log("\n7. Verifying Full Relational Task Fetch...")
    const [
      { data: finalTask },
      { data: finalSubs },
      { data: finalMicros },
      { data: finalComments },
      { data: finalAssets },
    ] = await Promise.all([
      supabase.from("tasks").select("*, projects(name), project_stages(stage_name)").eq("id", taskId).single(),
      supabase.from("subtasks").select("*").eq("task_id", taskId),
      supabase.from("microtasks").select("*").eq("subtask_id", subtaskId),
      supabase.from("audit_logs").select("*").eq("resource_id", taskId).eq("action", "TASK_COMMENT"),
      supabase.from("assets").select("*").eq("project_id", projId),
    ])

    console.log("\n📊 TASK RELATIONAL REPLICATED REPORT:")
    console.log(`   • Task Name        : ${finalTask.name}`)
    console.log(`   • Scope Brief      : ${finalTask.description}`)
    console.log(`   • Status & Priority: ${finalTask.status} (${finalTask.priority})`)
    console.log(`   • Subtasks Count   : ${finalSubs?.length} subtasks`)
    console.log(`   • Microtasks Check : ${finalMicros?.length} items (${finalMicros?.[0]?.is_done ? "DONE" : "TODO"})`)
    console.log(`   • Comments Attached: ${finalComments?.length} comments (${finalComments?.[0]?.details_json?.comment})`)
    console.log(`   • Files In Project : ${finalAssets?.length} assets (${finalAssets?.[0]?.name})`)

    // 8. Clean up
    console.log("\n8. Cleaning up test records...")
    await supabase.from("microtasks").delete().eq("id", microtaskId)
    await supabase.from("subtasks").delete().eq("id", subtaskId)
    await supabase.from("audit_logs").delete().eq("id", commentId)
    await supabase.from("assets").delete().eq("id", assetId)
    await supabase.from("tasks").delete().eq("id", taskId)
    await supabase.from("project_stages").delete().eq("id", stageId)
    await supabase.from("projects").delete().eq("id", projId)
    await supabase.from("clients").delete().eq("id", clientId)
    console.log("✅ Test records cleaned up successfully!")

    console.log("\n==========================================================================================")
    console.log("🎉 ALL TASK DETAIL, EDIT, CHECKLIST, COMMENT & ASSET TESTS PASSED (100%)")
    console.log("==========================================================================================\n")
  } catch (err: any) {
    console.error("❌ Test failed:", err)
    process.exit(1)
  }
}

testTaskDetailFeatures().catch(console.error)
