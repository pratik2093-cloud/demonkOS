import { NextResponse } from "next/server"
import { getSavedViews, createSavedView } from "@/lib/operations_store"

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const context = searchParams.get("context") || undefined
    const views = getSavedViews(context)
    return NextResponse.json(views)
  } catch (error) {
    console.error("GET Saved Views error:", error)
    return NextResponse.json({ error: "Failed to fetch saved views" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    if (!body.name || !body.context) {
      return NextResponse.json({ error: "Name and context are required" }, { status: 400 })
    }

    const created = createSavedView({
      user_id: body.user_id || "user-default",
      context: body.context,
      name: body.name,
      filters: body.filters || {},
      sort_by: body.sort_by,
      sort_direction: body.sort_direction,
    })

    return NextResponse.json(created, { status: 201 })
  } catch (error) {
    console.error("POST Saved View error:", error)
    return NextResponse.json({ error: "Failed to create saved view" }, { status: 500 })
  }
}
