import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { TimelogFormClient } from "@/components/timelog/TimelogFormClient"
import { TimelogTableClient } from "@/components/timelog/TimelogTableClient"

export default async function TimelogPage({
  searchParams,
}: {
  searchParams: Promise<{ projectId?: string }>
}) {
  const { projectId } = await searchParams
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login")

  const { data: userData } = await supabase.from("users").select("id, name, role").eq("supabase_id", user.id).single()

  const [
    { data: projects },
    { data: members },
    { data: recentLogs },
  ] = await Promise.all([
    supabase.from("projects").select("id, name, service_type").order("name"),
    supabase.from("users").select("id, name, role").order("name"),
    supabase.from("timelogs")
      .select("*, users(name), tasks(name), projects(name)")
      .order("date", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(100),
  ])

  const isDirectorOrPM = ["DIRECTOR", "PM"].includes(userData?.role ?? "")

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Studio Time Logging</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Track billable hours against stages, tasks, subtasks, and analyze team time log history
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Entry form */}
        <div className="lg:col-span-1">
          <TimelogFormClient
            projects={projects ?? []}
            currentUserId={userData?.id ?? ""}
            currentUserName={userData?.name ?? ""}
            preselectedProjectId={projectId ?? null}
          />
        </div>

        {/* Log table */}
        <div className="lg:col-span-2">
          <TimelogTableClient
            logs={recentLogs ?? []}
            members={members ?? []}
            projects={projects ?? []}
            currentUserId={userData?.id ?? ""}
            isDirectorOrPM={isDirectorOrPM}
          />
        </div>
      </div>
    </div>
  )
}
