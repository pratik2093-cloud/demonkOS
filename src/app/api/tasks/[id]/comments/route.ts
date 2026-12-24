import { NextRequest, NextResponse } from "next/server"
import { requireAuth, isUuid } from "@/lib/auth"

type Params = Promise<{ id: string }>

export async function POST(req: NextRequest, { params }: { params: Params }) {
  const auth = await requireAuth()
  if (!auth.ok) return auth.response
  const { supabase, user, name } = auth.ctx
  const { id: taskId } = await params
  if (!isUuid(taskId)) {
    return NextResponse.json({ error: "Invalid task ID" }, { status: 400 })
  }

  const body = await req.json()
  const { comment, projectId } = body

  if (!comment || typeof comment !== "string" || !comment.trim()) {
    return NextResponse.json({ error: "Comment text is required" }, { status: 400 })
  }
  if (projectId && !isUuid(projectId)) {
    return NextResponse.json({ error: "Invalid projectId" }, { status: 400 })
  }

  const commentId = crypto.randomUUID()
  const newComment = {
    id: commentId,
    user_id: user.id,
    user_email: user.email || null,
    action: "TASK_COMMENT",
    resource_type: "TASK",
    resource_id: taskId,
    status: "SUCCESS",
    details_json: {
      taskId,
      projectId: projectId || null,
      comment: comment.trim().slice(0, 4000),
      authorName: name || user.email?.split("@")[0] || "Team Member",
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
