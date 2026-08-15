import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { TeamHubClient } from "@/components/attendance/TeamHubClient"

export default async function TeamPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login")

  const todayStr = new Date().toISOString().split("T")[0]

  const [
    { data: userData },
    { data: members },
    { data: attendance },
    { data: leaves },
  ] = await Promise.all([
    supabase.from("users").select("role, name, id, supabase_id").eq("supabase_id", user.id).single(),
    supabase.from("users").select("id, name, role, email").order("name"),
    supabase.from("attendance").select("*").eq("date", todayStr),
    supabase.from("leave_requests").select("*").order("created_at", { ascending: false }),
  ])

  const role = userData?.role ?? "DESIGNER"
  const currentUserId = userData?.id ?? user.id

  return (
    <TeamHubClient
      currentUserId={currentUserId}
      role={role}
      members={members ?? []}
      initialAttendance={attendance ?? []}
      initialLeaves={leaves ?? []}
    />
  )
}
