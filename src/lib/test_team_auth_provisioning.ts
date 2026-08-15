import { createClient } from "@supabase/supabase-js"
import * as dotenv from "dotenv"
import * as path from "path"

dotenv.config({ path: path.resolve(__dirname, "../../.env.local") })

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://zrinrtobzklsqjcuyjms.supabase.co"
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ""
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || ""

const adminSupabase = createClient(supabaseUrl, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
})
const clientSupabase = createClient(supabaseUrl, anonKey)

async function testTeamAuthProvisioning() {
  console.log("==========================================================================================")
  console.log("🧪 TESTING AUTOMATIC SUPABASE AUTH USER PROVISIONING & PASSWORD RESETS")
  console.log("==========================================================================================\n")

  const testEmail = `test_designer_${Date.now()}@demonkos.test`
  const testName = "Aarav Sharma"
  const testRole = "DESIGNER"
  const initialPassword = "Demonk@Test1234!"
  const updatedPassword = "Demonk@NewPassword5678!"

  // 1. Provision user via Admin Auth API (replicating POST /api/team)
  console.log("Step 1: Provisioning new team member in auth.users and public.users...")
  const { data: createdAuth, error: authErr } = await adminSupabase.auth.admin.createUser({
    email: testEmail,
    password: initialPassword,
    email_confirm: true,
    user_metadata: { name: testName, role: testRole },
  })

  if (authErr || !createdAuth.user) {
    console.error("❌ Failed to create auth user:", authErr)
    process.exit(1)
  }
  console.log(`  ✅ Created auth user: ${createdAuth.user.id} (${createdAuth.user.email})`)

  // Insert into public.users
  const newUserId = crypto.randomUUID()
  const { data: dbUser, error: dbErr } = await adminSupabase.from("users").insert({
    id: newUserId,
    supabase_id: createdAuth.user.id,
    name: testName,
    email: testEmail,
    role: testRole,
    is_active: true,
  }).select().single()

  if (dbErr || !dbUser) {
    console.error("❌ Failed to insert public.users record:", dbErr)
    process.exit(1)
  }
  console.log(`  ✅ Linked public.users record: ${dbUser.id}`)

  // 2. Test Login with Initial Password
  console.log("\nStep 2: Testing login with initial password via Supabase Auth...")
  const { data: loginSession, error: loginErr } = await clientSupabase.auth.signInWithPassword({
    email: testEmail,
    password: initialPassword,
  })

  if (loginErr || !loginSession.session) {
    console.error("❌ Initial login failed:", loginErr)
    process.exit(1)
  }
  console.log(`  ✅ Initial login successful! Token issued for ${loginSession.user.email}`)

  // 3. Test Director Password Reset
  console.log("\nStep 3: Testing Director password update in Supabase Auth...")
  const { error: resetErr } = await adminSupabase.auth.admin.updateUserById(createdAuth.user.id, {
    password: updatedPassword,
  })

  if (resetErr) {
    console.error("❌ Password update failed:", resetErr)
    process.exit(1)
  }
  console.log(`  ✅ Password updated to: ${updatedPassword}`)

  // 4. Test Login with New Password
  console.log("\nStep 4: Testing login with new password...")
  const { data: newLoginSession, error: newLoginErr } = await clientSupabase.auth.signInWithPassword({
    email: testEmail,
    password: updatedPassword,
  })

  if (newLoginErr || !newLoginSession.session) {
    console.error("❌ New password login failed:", newLoginErr)
    process.exit(1)
  }
  console.log(`  ✅ Login with updated password successful!`)

  // 5. Test Old Password is now Rejected
  console.log("\nStep 5: Verifying old password is now rejected...")
  const { error: oldLoginErr } = await clientSupabase.auth.signInWithPassword({
    email: testEmail,
    password: initialPassword,
  })

  if (!oldLoginErr) {
    console.error("❌ Old password was unexpectedly accepted!")
    process.exit(1)
  }
  console.log(`  ✅ Old password rejected as expected: ${oldLoginErr.message}`)

  // 6. Cleanup test records
  console.log("\nStep 6: Cleaning up test account...")
  await adminSupabase.from("users").delete().eq("id", newUserId)
  await adminSupabase.auth.admin.deleteUser(createdAuth.user.id)
  console.log("  ✅ Test records deleted cleanly.")

  console.log("\n==========================================================================================")
  console.log("🎉 ALL TEAM AUTH PROVISIONING & PASSWORD RESET TESTS PASSED (100%)")
  console.log("==========================================================================================\n")
}

testTeamAuthProvisioning()
