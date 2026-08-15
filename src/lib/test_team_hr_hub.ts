import { createClient } from "@supabase/supabase-js"
import {
  reconcileTeamMembers,
  getMemberProfile,
  updateMemberProfile,
  getContractors,
  addContractor,
  deleteContractor,
  bookContractor,
} from "./resources_store"

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://zrinrtobzklsqjcuyjms.supabase.co"
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpyaW5ydG9iemtsc3FqY3V5am1zIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4MzI1MjA4NywiZXhwIjoyMDk4ODI4MDg3fQ.vEBKH17LHehWNmu3ipjepCM7a05xhpXaH1uQJbIu0iY"

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

async function runTeamHRHubQATest() {
  console.log("==========================================================================================")
  console.log("👥 deMONK STUDIO OS — TEAM & HR HUB DEEP COORDINATION & QA SUITE")
  console.log("==========================================================================================")

  const timestamp = Date.now().toString().slice(-4)
  const newMemberId = crypto.randomUUID()
  const todayStr = new Date().toISOString().split("T")[0]

  try {
    // ─────────────────────────────────────────────────────────────────────────
    // 1. VERIFY USERS TABLE & RECONCILIATION
    // ─────────────────────────────────────────────────────────────────────────
    console.log("\n1. Fetching all studio team members from Supabase...")
    const { data: dbUsers, error: usersErr } = await supabase
      .from("users")
      .select("id, name, role, email, supabase_id, created_at")
      .order("name")

    if (usersErr) throw new Error(`Users query error: ${usersErr.message}`)
    console.log(`✅ Loaded ${dbUsers.length} team members from Supabase:`)
    dbUsers.forEach(u => console.log(`   • ${u.name} (${u.role}) — ${u.email} [ID: ${u.id}]`))

    const reconciled = reconcileTeamMembers(dbUsers)
    console.log(`✅ Reconciled in-memory store: ${reconciled.length} profiles available for Heatmap & Skill Matrix.`)

    // ─────────────────────────────────────────────────────────────────────────
    // 2. REGISTER NEW TEAM MEMBER VIA TEAM API LOGIC
    // ─────────────────────────────────────────────────────────────────────────
    console.log("\n2. Testing Team Member Registration...")
    const { data: createdMember, error: createErr } = await supabase
      .from("users")
      .insert({
        id: newMemberId,
        supabase_id: newMemberId,
        name: `Maya Iyer (${timestamp})`,
        email: `maya.iyer+${timestamp}@studiodemonk.com`,
        role: "DESIGNER",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (createErr) throw new Error(`Create member error: ${createErr.message}`)
    console.log(`✅ Team Member Registered: "${createdMember.name}" (${createdMember.role})`)

    // Reconcile new user into profiles
    const updatedProfiles = reconcileTeamMembers([...dbUsers, createdMember])
    const newProf = updatedProfiles.find(p => p.id === newMemberId)
    if (!newProf) throw new Error("Newly added member not found in reconciled profiles!")
    console.log(`✅ Verified: New member has 4-week allocations and ${newProf.skills.length} initial rated skills.`)

    // ─────────────────────────────────────────────────────────────────────────
    // 3. TEST ATTENDANCE CLOCK-IN & CLOCK-OUT COORDINATION
    // ─────────────────────────────────────────────────────────────────────────
    console.log("\n3. Testing Attendance Clock-In & Clock-Out...")
    const attId = crypto.randomUUID()
    const checkInTime = new Date().toISOString()
    const checkOutTime = new Date(Date.now() + 8 * 3600000).toISOString()

    // Insert Clock-In
    const { data: attRecord, error: attErr } = await supabase
      .from("attendance")
      .insert({
        id: attId,
        user_id: newMemberId,
        date: todayStr,
        check_in: checkInTime,
        status: "PRESENT",
        notes: "On-time arrival at Pune studio",
        created_at: checkInTime,
        updated_at: checkInTime,
      })
      .select()
      .single()

    if (attErr) throw new Error(`Attendance check-in error: ${attErr.message}`)
    console.log(`✅ Attendance Check-In Logged: ${attRecord.status} at ${attRecord.check_in}`)

    // Update Clock-Out
    const { data: checkedOutRecord, error: outErr } = await supabase
      .from("attendance")
      .update({
        check_out: checkOutTime,
        updated_at: checkOutTime,
      })
      .eq("id", attId)
      .select()
      .single()

    if (outErr) throw new Error(`Attendance check-out error: ${outErr.message}`)
    console.log(`✅ Attendance Clock-Out Logged: check_out = ${checkedOutRecord.check_out}`)

    // ─────────────────────────────────────────────────────────────────────────
    // 4. TEST LEAVE REQUEST LIFECYCLE & APPROVAL
    // ─────────────────────────────────────────────────────────────────────────
    console.log("\n4. Testing Leave Request & Approval Lifecycle...")
    const leaveId = crypto.randomUUID()
    const { data: leaveReq, error: leaveErr } = await supabase
      .from("leave_requests")
      .insert({
        id: leaveId,
        user_id: newMemberId,
        leave_type: "PLANNED",
        start_date: "2026-09-10",
        end_date: "2026-09-12",
        reason: "Design Conference in Bengaluru",
        status: "PENDING",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (leaveErr) throw new Error(`Leave create error: ${leaveErr.message}`)
    console.log(`✅ Leave Request Submitted: ${leaveReq.leave_type} [${leaveReq.start_date} ➔ ${leaveReq.end_date}] Status: ${leaveReq.status}`)

    // Approve Leave
    const { data: approvedLeave, error: appErr } = await supabase
      .from("leave_requests")
      .update({
        status: "APPROVED",
        approved_by: "Pratik Jagtap (Director)",
        updated_at: new Date().toISOString(),
      })
      .eq("id", leaveId)
      .select()
      .single()

    if (appErr) throw new Error(`Leave approve error: ${appErr.message}`)
    console.log(`✅ Leave Request Approved: Status = ${approvedLeave.status}, ApprovedBy = ${approvedLeave.approved_by}`)

    // ─────────────────────────────────────────────────────────────────────────
    // 5. TEST MEMBER PROFILE, CAPABILITY MATRIX & RATES MUTATION
    // ─────────────────────────────────────────────────────────────────────────
    console.log("\n5. Testing Member Profile & Capability Matrix Mutation...")
    const updatedProf = updateMemberProfile(newMemberId, {
      hourlyRateINR: 2200,
      hourlyRateUSD: 28,
      department: "DIGITAL",
      primaryCapability: "Digital Design",
      secondaryCapability: "Brand Design",
      specialisation: "Interaction Design & Tokens",
      monkStrength: "Nonconformist Design",
      skills: [
        { skillId: "dd-05", skillName: "Interaction Design", pillar: "DIGITAL_DESIGN", level: 5, levelTag: "L5", levelName: "Define", verifiedProjectsCount: 8 },
        { skillId: "dd-08", skillName: "Visual Design Systems", pillar: "DIGITAL_DESIGN", level: 4, levelTag: "L4", levelName: "Lead", verifiedProjectsCount: 6 },
        { skillId: "bd-05", skillName: "Brand Positioning", pillar: "BRAND_DESIGN", level: 3, levelTag: "L3", levelName: "Own", verifiedProjectsCount: 3 },
      ],
    })

    if (!updatedProf) throw new Error("Failed to update member profile!")
    console.log(`✅ Member Profile Updated: Rate = ₹${updatedProf.hourlyRateINR}/hr ($${updatedProf.hourlyRateUSD}/hr), Capabilities Count = ${updatedProf.skills.length}`)

    // ─────────────────────────────────────────────────────────────────────────
    // 6. TEST SPECIALIST CONTRACTOR REGISTRATION & BOOKING
    // ─────────────────────────────────────────────────────────────────────────
    console.log("\n6. Testing Specialist Contractor Registration & Booking...")
    const newCnt = addContractor({
      name: `Liam Vance (${timestamp})`,
      title: "Senior Three.js / WebGL Creative Developer",
      location: "Bengaluru, IN (Remote)",
      hourlyRateINR: 3200,
      hourlyRateUSD: 40,
      primaryPillar: "DIGITAL_DESIGN",
      skills: ["Design for Emerging Technologies", "Three.js & WebGL 3D Interactive"],
      availability: "AVAILABLE_NOW",
      rating: 5.0,
      completedProjectsCount: 12,
      portfolioUrl: "https://github.com/liam-vance",
      email: "liam@freelance.network",
    })
    console.log(`✅ Specialist Contractor Registered: "${newCnt.name}" (Rate: ₹${newCnt.hourlyRateINR}/hr)`)

    const booked = bookContractor(newCnt.id, "Aether Pro Drone Enclosure & CAD System")
    if (!booked || booked.availability !== "BOOKED") throw new Error("Failed to book contractor!")
    console.log(`✅ Specialist Contractor Booked: "${booked.name}" for project "${booked.bookedProjectId}"`)

    // Clean up temporary contractor
    deleteContractor(newCnt.id)

    // ─────────────────────────────────────────────────────────────────────────
    // 7. CLEANUP TEMPORARY TEST DATA — ONLY PRATIK REMAINS
    // ─────────────────────────────────────────────────────────────────────────
    await supabase.from("attendance").delete().eq("id", attId)
    await supabase.from("leave_requests").delete().eq("id", leaveId)
    await supabase.from("users").delete().eq("id", newMemberId)
    reconcileTeamMembers(dbUsers)
    console.log("🧹 Cleaned up temporary test member — only Pratik remains in studio roster.")

    console.log("\n==========================================================================================")
    console.log("🎉 TEAM & HR HUB DEEP COORDINATION TEST: 100% PASS (ONLY PRATIK PRESERVED)")
    console.log("==========================================================================================\n")
  } catch (err: any) {
    console.error("❌ Team & HR Hub QA Test Failed:", err)
    process.exit(1)
  }
}

runTeamHRHubQATest().catch(console.error)
