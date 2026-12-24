import { NextRequest, NextResponse } from "next/server"
import { requireAuth, isSafeHttpUrl, isUuid } from "@/lib/auth"

type Params = Promise<{ id: string }>

export async function POST(req: NextRequest, { params }: { params: Params }) {
  const auth = await requireAuth()
  if (!auth.ok) return auth.response
  const { supabase } = auth.ctx
  const { id: taskId } = await params
  if (!isUuid(taskId)) {
    return NextResponse.json({ error: "Invalid task ID" }, { status: 400 })
  }

  const body = await req.json()
  const { name, url, assetType, category, projectId } = body

  if (!url?.trim() || !isSafeHttpUrl(url)) {
    return NextResponse.json({ error: "Valid http:// or https:// asset URL is required" }, { status: 400 })
  }

  // If projectId is not provided, look it up from the task
  let targetProjectId = projectId
  if (!targetProjectId) {
    const { data: task } = await supabase.from("tasks").select("project_id").eq("id", taskId).maybeSingle()
    targetProjectId = task?.project_id
  }

  if (!targetProjectId) {
    return NextResponse.json({ error: "Project ID not found" }, { status: 400 })
  }

  const assetId = crypto.randomUUID()
  const newAsset = {
    id: assetId,
    project_id: targetProjectId,
    name: name?.trim() || "Task Deliverable Link",
    asset_type: assetType || "LINK",
    url: url.trim(),
    category: category || "DELIVERABLE",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }

  const { data, error } = await supabase.from("assets").insert(newAsset).select().single()
  if (error) {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }

  return NextResponse.json(data || newAsset, { status: 201 })
}
