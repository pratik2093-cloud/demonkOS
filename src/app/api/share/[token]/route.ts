import { NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"
import { createAdminClient } from "@/lib/supabase/admin"
import { createClient } from "@/lib/supabase/server"
import { isSafeToken } from "@/lib/auth"
import { PORTAL_COOKIE_NAME, verifyPortalSessionToken } from "@/lib/client_portal_security"

export async function GET(_req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  try {
    const { token } = await params
    if (!isSafeToken(token)) {
      return NextResponse.json({ error: "Invalid link" }, { status: 400 })
    }

    // Require either a valid studio user session OR a verified portal session cookie for this token
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    const cookieStore = await cookies()
    const portalSession = verifyPortalSessionToken(cookieStore.get(PORTAL_COOKIE_NAME)?.value, token)

    if (!user && !portalSession) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const admin = await createAdminClient()
    const { data: shareToken, error: tokenError } = await admin
      .from("client_share_tokens")
      .select("id, token, project_id, show_financials, is_active")
      .eq("token", token)
      .eq("is_active", true)
      .maybeSingle()

    if (tokenError || !shareToken) {
      return NextResponse.json({ error: "Link not found or expired" }, { status: 404 })
    }

    const projectId = shareToken.project_id
    const [{ data: rawProject }, { data: stages }, { data: tasks }, { data: invoices }] = await Promise.all([
      admin
        .from("projects")
        .select("id, name, service_type, status, deadline, quoted_price, client:clients(id, name)")
        .eq("id", projectId)
        .maybeSingle(),
      admin
        .from("project_stages")
        .select("id, stage_name, sort_order, total_hours")
        .eq("project_id", projectId)
        .order("sort_order"),
      admin
        .from("tasks")
        .select("id, name, status, stage_id, due_date")
        .eq("project_id", projectId),
      shareToken.show_financials
        ? admin
            .from("invoices")
            .select("id, invoice_number, milestone_name, total_amount, status, due_date, paid_date")
            .eq("project_id", projectId)
        : Promise.resolve({ data: [] }),
    ])

    const projectPayload = rawProject
      ? {
          id: rawProject.id,
          name: rawProject.name,
          service_type: rawProject.service_type,
          status: rawProject.status,
          deadline: rawProject.deadline,
          ...(shareToken.show_financials ? { quoted_price: rawProject.quoted_price } : {}),
          client: rawProject.client,
          project_stages: stages ?? [],
          tasks: tasks ?? [],
          invoices: invoices ?? [],
        }
      : null

    return NextResponse.json({
      data: {
        id: shareToken.id,
        token: shareToken.token,
        show_financials: shareToken.show_financials,
        project: projectPayload,
      },
    })
  } catch (err) {
    console.error("Error fetching share data:", err)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
