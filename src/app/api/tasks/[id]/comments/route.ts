import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

type Params = Promise<{ id: string }>

export async function POST(req: NextRequest, { params }: { params: Params }) {
  const { id: taskId } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await req.json()
  const { comment, authorName, projectId } = body

  if (!comment?.trim()) {
    return NextResponse.json({ error: "Comment text is required" }, { status: 400 })
  }

  const commentId = crypto.randomUUID()
  const newComment = {
    id: commentId,
    user_id: user.id,
    user_email: user.email || "member@studiodemonk.com",
    action: "TASK_COMMENT",
    resource_type: "TASK",
    resource_id: taskId,
    status: "SUCCESS",
    details_json: {
      taskId,
      projectId: projectId || null,
      comment: comment.trim(),
      authorName: authorName || user.email?.split("@")[0] || "Team Member",
    },
    created_at: new Date().toISOString(),
  }

  const { error } = await supabase.from("audit_logs").insert(newComment)
  if (error) {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }

  return NextResponse.json({
    id: commentId,
    authorName: newComment.details_json.authorName,
    authorEmail: newComment.user_email,
    comment: newComment.details_json.comment,
    createdAt: newComment.created_at,
  }, { status: 201 })
}
