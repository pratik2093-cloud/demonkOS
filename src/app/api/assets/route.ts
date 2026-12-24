import { NextResponse } from "next/server"
import { requireAuth, isSafeHttpUrl, isUuid } from "@/lib/auth"

export async function GET(request: Request) {
  const auth = await requireAuth()
  if (!auth.ok) return auth.response
  const { supabase } = auth.ctx

  const { searchParams } = new URL(request.url)
  const projectId = searchParams.get("projectId")

  if (!projectId || !isUuid(projectId)) {
    return NextResponse.json({ error: "Valid projectId is required" }, { status: 400 })
  }

  const { data, error } = await supabase
    .from("assets")
    .select("*")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false })

  if (error) {
    return NextResponse.json({ error: "Failed to fetch assets" }, { status: 500 })
  }

  return NextResponse.json({ assets: data })
}

export async function POST(request: Request) {
  const auth = await requireAuth()
  if (!auth.ok) return auth.response
  const { supabase } = auth.ctx

  try {
    const json = await request.json()
    const { projectId, name, assetType, url, category } = json

    if (!projectId || !name || !assetType || !url || !category) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }
    if (!isUuid(projectId)) {
      return NextResponse.json({ error: "Invalid projectId" }, { status: 400 })
    }
    if (!isSafeHttpUrl(url)) {
      return NextResponse.json({ error: "Asset URL must use http:// or https://" }, { status: 400 })
    }

    const { data, error } = await supabase
      .from("assets")
      .insert({
        id: crypto.randomUUID(),
        project_id: projectId,
        name: String(name).trim().slice(0, 200),
        asset_type: String(assetType).trim().slice(0, 60),
        url: String(url).trim(),
        category: String(category).trim().slice(0, 60),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: "Failed to create asset" }, { status: 500 })
    }

    return NextResponse.json({ asset: data })
  } catch (err) {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 })
  }
}
