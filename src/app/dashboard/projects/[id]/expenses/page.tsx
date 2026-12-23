import { redirect } from "next/navigation"
import Link from "next/link"
import { createClient } from "@/lib/supabase/server"
import { Button } from "@/components/ui/button"
import { ProjectTabNav } from "@/components/projects/ProjectTabNav"
import { ExpenseTrackerClient } from "@/components/expenses/ExpenseTrackerClient"
import { ArrowLeft } from "lucide-react"

export default async function ExpensesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login")

  const { data: userData } = await supabase.from("users").select("role").eq("supabase_id", user.id).single()
  const role = userData?.role || "CREATOR"
  if (!["DIRECTOR", "PM"].includes(role)) {
    redirect("/dashboard")
  }

  const [
    { data: project },
    { data: expenses }
  ] = await Promise.all([
    supabase.from("projects").select("id, name, service_type, quoted_price").eq("id", id).single(),
    supabase.from("expenses").select("*").eq("project_id", id).order("expense_date", { ascending: false })
  ])

  if (!project) redirect("/dashboard/projects")

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/projects">
          <Button variant="ghost" size="sm"><ArrowLeft className="h-4 w-4" /></Button>
        </Link>
        <div>
          <h1 className="text-xl font-bold">{project.name}</h1>
          <p className="text-xs text-muted-foreground">{String(project.service_type).replace(/_/g, " ")} · Expenses</p>
        </div>
      </div>

      <ProjectTabNav projectId={id} />

      <ExpenseTrackerClient
        projectId={id}
        quotedPrice={Number(project.quoted_price || 0)}
        initialExpenses={expenses || []}
        role={role}
      />
    </div>
  )
}
