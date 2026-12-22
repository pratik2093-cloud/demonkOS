import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { data: userData } = await supabase.from("users").select("role").eq("supabase_id", user.id).single()
  if (!userData || !["DIRECTOR", "PM"].includes(userData.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { id } = await params
  
  const { error } = await supabase.from("expenses").delete().eq("id", id)
  
  if (error) return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  return NextResponse.json({ success: true })
}
