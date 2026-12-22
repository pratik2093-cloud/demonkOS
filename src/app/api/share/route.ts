import { NextResponse } from "next/server"
import crypto from "crypto"
import { requireRole, isUuid } from "@/lib/auth"

export async function POST(req: Request) {
  try {
    const auth = await requireRole(["DIRECTOR", "PM"])
    if (!auth.ok) return auth.response
    const { supabase } = auth.ctx

    const { projectId, showFinancials = false, regenerate = false } = await req.json()

    if (!projectId || typeof projectId !== "string" || !isUuid(projectId)) {
      return NextResponse.json({ error: "Valid Project ID is required" }, { status: 400 })
    }

    // 1. Verify project exists before issuing a share token
    const { data: existingProject } = await supabase
      .from("projects")
      .select("id, name")
      .eq("id", projectId)
      .maybeSingle()

    if (!existingProject) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 })
    }

    // 2. Lookup existing active share token for this project
    const { data: existingToken, error: checkError } = await supabase
      .from("client_share_tokens")
      .select("*")
      .eq("project_id", projectId)
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle()

    if (checkError) {
      console.error("Error checking existing token:", checkError)
    }

    // 3. Return existing active token if not regenerating
    if (existingToken && !regenerate) {
      if (existingToken.show_financials !== showFinancials) {
        await supabase
          .from("client_share_tokens")
          .update({
            show_financials: showFinancials,
            updated_at: new Date().toISOString(),
          })
          .eq("id", existingToken.id)
      }
      return NextResponse.json({
        token: existingToken.token,
        url: `/share/${existingToken.token}`,
      })
    }

    // 4. Deactivate old tokens if regenerating
    if (existingToken && regenerate) {
      await supabase
        .from("client_share_tokens")
        .update({ is_active: false, updated_at: new Date().toISOString() })
        .eq("project_id", projectId)
    }

    // 5. Generate and insert new share token
    const token = crypto.randomUUID().toString()
    const newId = crypto.randomUUID().toString()

    const { error: insertError } = await supabase.from("client_share_tokens").insert({
      id: newId,
      project_id: projectId,
      token: token,
      is_active: true,
      show_financials: showFinancials,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })

    if (insertError) {
      console.error("Error creating token:", insertError)
      return NextResponse.json({ error: insertError.message || "Database error" }, { status: 500 })
    }

    return NextResponse.json({ token, url: `/share/${token}` })
  } catch (err: any) {
    console.error("Error in share link generation:", err)
    return NextResponse.json({ error: err?.message || "Internal server error" }, { status: 500 })
  }
}
