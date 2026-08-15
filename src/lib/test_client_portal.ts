import { createClient } from "@supabase/supabase-js"
import { generateClientCredentials, verifyClientCredentials } from "./client_portal_security"

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://zrinrtobzklsqjcuyjms.supabase.co"
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpyaW5ydG9iemtsc3FqY3V5am1zIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4MzI1MjA4NywiZXhwIjoyMDk4ODI4MDg3fQ.vEBKH17LHehWNmu3ipjepCM7a05xhpXaH1uQJbIu0iY"

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

async function testClientPortalSecurityAndMilestones() {
  console.log("==========================================================================================")
  console.log("🧪 RUNNING CLIENT PORTAL SECURITY, MILESTONES & COMMUNICATION QA TEST")
  console.log("==========================================================================================")

  try {
    // 1. Fetch an active project
    const { data: project, error: pErr } = await supabase.from("projects").select("*, clients(*)").limit(1).single()
    if (pErr || !project) throw new Error("Could not find active project for testing")

    console.log(`\n1. Testing Client Credentials Generation for Project: "${project.name}" (ID: ${project.id})`)
    const clientData = Array.isArray(project.clients) ? project.clients[0] : project.clients
    const creds = generateClientCredentials(project.id, clientData?.id)

    console.log(`   Generated Client ID : ${creds.clientId}`)
    console.log(`   Generated Password  : ${creds.accessCode}`)

    // 2. Verify Credentials validation logic
    const isValid = verifyClientCredentials(project.id, creds.clientId, creds.accessCode, clientData?.id)
    if (!isValid) throw new Error("Client credentials failed verification!")
    console.log("✅ Credentials verification: SUCCESS")

    const isInvalid = verifyClientCredentials(project.id, "WRONG-ID", "WRONG-PASS", clientData?.id)
    if (isInvalid) throw new Error("Invalid credentials erroneously passed verification!")
    console.log("✅ Invalid credentials rejection: SUCCESS")

    // 3. Ensure Share Token exists
    let { data: shareToken } = await supabase.from("client_share_tokens").select("*").eq("project_id", project.id).eq("is_active", true).maybeSingle()
    if (!shareToken) {
      const newTokenId = crypto.randomUUID()
      const tokenString = crypto.randomUUID()
      const { data: createdToken, error: tErr } = await supabase.from("client_share_tokens").insert({
        id: newTokenId,
        project_id: project.id,
        token: tokenString,
        is_active: true,
        show_financials: false,
      }).select().single()
      if (tErr) throw new Error(`Failed to create share token: ${tErr.message}`)
      shareToken = createdToken
    }
    console.log(`✅ Active Share Token Verified: /share/${shareToken.token}`)

    // 4. Test Milestone Review and Sign-off Storage
    console.log("\n2. Testing Milestone Review & Client Sign-off Storage in Supabase...")
    const testReviewId = crypto.randomUUID()
    const testReviewer = "Aether Leadership (Client Lead)"
    const testComment = "[Stage 1: Concept Discovery] Client approval confirmed for initial form factor exploration and CAD layout."

    const { data: savedReview, error: rErr } = await supabase.from("client_reviews").insert({
      id: testReviewId,
      project_id: project.id,
      share_token: shareToken.token,
      status: "APPROVED",
      comment: testComment,
      reviewer_name: testReviewer,
      coord_x: null,
      coord_y: null,
    }).select().single()

    if (rErr || !savedReview) throw new Error(`Failed to save client review: ${rErr?.message}`)
    console.log(`✅ Milestone Sign-off Saved: ID=${savedReview.id}, Status=${savedReview.status}, Reviewer="${savedReview.reviewer_name}"`)

    // 5. Test Fetching Client Reviews for Project
    const { data: fetchedReviews, error: fErr } = await supabase.from("client_reviews").select("*").eq("project_id", project.id)
    if (fErr || !fetchedReviews || fetchedReviews.length === 0) throw new Error("Failed to fetch project client reviews")
    console.log(`✅ Retrieved ${fetchedReviews.length} client review & communication records from Supabase.`)

    // Clean up temporary test review
    await supabase.from("client_reviews").delete().eq("id", testReviewId)
    console.log("🧹 Cleaned up temporary test review record.")

    console.log("\n==========================================================================================")
    console.log("🎉 CLIENT PORTAL SECURITY & MILESTONE QA TEST: 100% PASS")
    console.log("==========================================================================================\n")
  } catch (err: any) {
    console.error("❌ Test Failed:", err)
    process.exit(1)
  }
}

testClientPortalSecurityAndMilestones()
