import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { TeamHubClient } from "@/components/attendance/TeamHubClient"
import { reconcileTeamMembers } from "@/lib/resources_store"

export const dynamic = "force-dynamic"
export const revalidate = 0

export default async function TeamPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login")

  const todayStr = new Date().toISOString().split("T")[0]

  let { data: userData } = await supabase
    .from("users")
    .select("role, name, id, supabase_id, email")
    .eq("supabase_id", user.id)
    .maybeSingle()

  if (!userData) {
    const res = await supabase.from("users").select("role, name, id, supabase_id, email").eq("id", user.id).maybeSingle()
    userData = res.data
  }

  const [
    { data: dbUsers },
    { data: attendance },
    { data: leaves },
    { data: projects },
    { data: tasks },
  ] = await Promise.all([
    supabase.from("users").select("id, name, role, email, avatar_url, supabase_id, created_at").order("name"),
    supabase.from("attendance").select("*").eq("date", todayStr),
    supabase.from("leave_requests").select("*").order("created_at", { ascending: false }),
    supabase.from("projects").select("id, name, status, service_type").order("name"),
    supabase.from("tasks").select("id, name, project_id, assigned_to, estimated_hours, status"),
  ])

  const role = userData?.role ?? "DESIGNER"
  const currentUserId = userData?.id ?? user.id
  const members = dbUsers ?? []

  // Reconcile in-memory store so heatmap and profile views match DB
  reconcileTeamMembers(members)

  return (
    <TeamHubClient
      currentUserId={currentUserId}
      currentUserSupabaseId={user.id}
      role={role}
      members={members}
      initialAttendance={attendance ?? []}
      initialLeaves={leaves ?? []}
      projects={projects ?? []}
      tasks={tasks ?? []}
    />
  )
}
