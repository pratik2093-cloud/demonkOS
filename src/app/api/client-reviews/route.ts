import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET(req: NextRequest) {
  const supabase = await createClient()
  const { searchParams } = new URL(req.url)
  const token = searchParams.get("token")
  const projectId = searchParams.get("projectId")

  let query = supabase
    .from("client_reviews")
    .select("*")
    .order("created_at", { ascending: false })

  if (token) {
    query = query.eq("share_token", token)
  } else if (projectId) {
    query = query.eq("project_id", projectId)
  } else {
    return NextResponse.json({ error: "token or projectId required" }, { status: 400 })
  }

  const { data, error } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data ?? [])
}

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const body = await req.json()
  const { projectId, shareToken, assetId, status, comment, coordX, coordY, reviewerName } = body

  if (!projectId || !comment?.trim() || !reviewerName?.trim()) {
    return NextResponse.json({ error: "projectId, comment and reviewerName required" }, { status: 400 })
  }

  const now = new Date().toISOString()

  let finalShareToken = shareToken || "direct"
  if (!shareToken || shareToken === "direct") {
    const { data: st } = await supabase
      .from("client_share_tokens")
      .select("token")
      .eq("project_id", projectId)
      .eq("is_active", true)
      .maybeSingle()
    if (st?.token) finalShareToken = st.token
  }

  const { data, error } = await supabase
    .from("client_reviews")
    .insert({
      id: crypto.randomUUID(),
      project_id: projectId,
      share_token: finalShareToken,
      asset_id: assetId || null,
      status: status || "PENDING",
      comment: comment.trim(),
      coord_x: coordX !== undefined ? Number(coordX) : null,
      coord_y: coordY !== undefined ? Number(coordY) : null,
      reviewer_name: reviewerName.trim(),
      created_at: now,
      updated_at: now,
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Send an in-app notification to the studio team
  try {
    const { data: project } = await supabase.from("projects").select("name").eq("id", projectId).single()
    await supabase.from("notifications").insert({
      id: crypto.randomUUID(),
      user_id: "all",
      type: "CLIENT_FEEDBACK",
      title: `Client Feedback: ${reviewerName} (${status || "Comment"})`,
      body: `"${comment.slice(0, 100)}" on ${project?.name ?? "Project"}`,
      link: `/dashboard/projects/${projectId}/feedback`,
      is_read: false,
      created_at: now,
    })
  } catch (nErr) {
    console.error("Failed to generate notification for client review", nErr)
  }

  return NextResponse.json(data, { status: 201 })
}
