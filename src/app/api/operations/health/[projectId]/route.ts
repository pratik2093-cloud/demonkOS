import { NextResponse } from "next/server"
import { calculateProjectHealth } from "@/lib/project_intelligence"
import { requireAuth, isUuid } from "@/lib/auth"

export async function GET(
  request: Request,
  { params }: { params: Promise<{ projectId: string }> }
) {
  const auth = await requireAuth()
  if (!auth.ok) return auth.response
  const { supabase } = auth.ctx
  try {
    const { projectId } = await params
    if (!isUuid(projectId)) {
      return NextResponse.json({ error: "Invalid project ID" }, { status: 400 })
    }

    const [
      { data: project },
      { data: stages },
      { data: tasks },
      { data: invoices },
      { data: expenses },
      { data: reviews },
    ] = await Promise.all([
      supabase.from("projects").select("*").eq("id", projectId).maybeSingle(),
      supabase.from("project_stages").select("*").eq("project_id", projectId),
      supabase.from("tasks").select("*").eq("project_id", projectId),
      supabase.from("invoices").select("*").eq("project_id", projectId),
      supabase.from("expenses").select("*").eq("project_id", projectId),
      supabase.from("client_reviews").select("*").eq("project_id", projectId),
    ])

    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 })
    }

    const health = calculateProjectHealth({
      project,
      stages: stages || [],
      tasks: tasks || [],
      invoices: invoices || [],
      expenses: expenses || [],
      reviews: reviews || [],
    })

    return NextResponse.json(health)
  } catch (error) {
    console.error("Health calculation API error:", error)
    return NextResponse.json({ error: "Failed to calculate project health" }, { status: 500 })
  }
}
