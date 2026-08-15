import { createClient } from "@/lib/supabase/server"

export type AuditAction =
  | "USER_LOGIN"
  | "USER_LOGOUT"
  | "PROJECT_CREATED"
  | "PROJECT_UPDATED"
  | "PROJECT_LOCKED"
  | "STAGE_UPDATED"
  | "TASK_CREATED"
  | "TASK_STATUS_CHANGED"
  | "TIMELOG_CREATED"
  | "INVOICE_GENERATED"
  | "INVOICE_STATUS_CHANGED"
  | "CONTRACT_CREATED"
  | "CONTRACT_SIGNED"
  | "PURCHASE_ORDER_ISSUED"
  | "SHARE_LINK_ACCESSED"
  | "CLIENT_FEEDBACK_SUBMITTED"
  | "ATTENDANCE_CHECK_IN"
  | "ATTENDANCE_CHECK_OUT"
  | "LEAVE_REQUESTED"
  | "LEAVE_APPROVED"
  | "SECURITY_ANOMALY"
  | "UNAUTHORIZED_ACCESS_ATTEMPT"

export interface AuditLogPayload {
  userId?: string
  userEmail?: string
  action: AuditAction
  resourceType: string
  resourceId?: string
  ipAddress?: string
  userAgent?: string
  status?: "SUCCESS" | "WARNING" | "SECURITY_ALERT" | "FAILED"
  details?: Record<string, any>
}

/**
 * Global audit logging helper for deMONK Studio OS.
 * Records user actions, financial state changes, and security events.
 */
export async function recordAuditLog(payload: AuditLogPayload) {
  try {
    const supabase = await createClient()
    const now = new Date().toISOString()

    let user_id = payload.userId
    let user_email = payload.userEmail

    if (!user_id) {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        user_id = user.id
        user_email = user.email || user_email
      }
    }

    await supabase.from("audit_logs").insert({
      id: crypto.randomUUID(),
      user_id: user_id || "anonymous_or_system",
      user_email: user_email || null,
      action: payload.action,
      resource_type: payload.resourceType,
      resource_id: payload.resourceId || null,
      ip_address: payload.ipAddress || null,
      user_agent: payload.userAgent || null,
      status: payload.status || "SUCCESS",
      details_json: payload.details || {},
      created_at: now,
    })
  } catch (err) {
    // Audit logging should never crash the main application flow
    console.error("Audit log error:", err)
  }
}
