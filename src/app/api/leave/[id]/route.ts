import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function PATCH(
  req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const params = await props.params
  const { id } = params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { data: userData } = await supabase
    .from("users")
    .select("role, name")
    .eq("supabase_id", user.id)
    .single()

  if (!["DIRECTOR", "PM"].includes(userData?.role ?? "")) {
    return NextResponse.json({ error: "Forbidden: only Directors and PMs can approve leave" }, { status: 403 })
  }

  const body = await req.json()
  const { status } = body // 'APPROVED' | 'REJECTED'

  if (!["APPROVED", "REJECTED", "PENDING"].includes(status)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 })
  }

  const now = new Date().toISOString()

  const { data, error } = await supabase
    .from("leave_requests")
    .update({
      status,
      approved_by: userData?.name ?? user.id,
      updated_at: now,
    })
    .eq("id", id)
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}
