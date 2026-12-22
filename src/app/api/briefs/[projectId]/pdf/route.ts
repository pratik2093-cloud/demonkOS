import { NextRequest, NextResponse } from "next/server"
import { requireAuth, isUuid } from "@/lib/auth"

type Params = Promise<{ projectId: string }>

export async function GET(_req: NextRequest, { params }: { params: Params }) {
  const auth = await requireAuth()
  if (!auth.ok) return auth.response
  const { supabase } = auth.ctx
  const { projectId } = await params
  if (!isUuid(projectId)) return NextResponse.json({ error: "Invalid project ID" }, { status: 400 })

  const { data: brief, error } = await supabase
    .from("briefs")
    .select("*, projects(name, service_type, quoted_price), clients(name, contact_person, email, phone, location, gst_number)")
    .eq("project_id", projectId)
    .single()

  if (error || !brief) return NextResponse.json({ error: "Brief not found" }, { status: 404 })

  const { renderToBuffer } = await import("@react-pdf/renderer")
  const { BriefPDF }       = await import("@/components/briefs/BriefPDF")
  const React              = await import("react")

  const project = brief.projects as any
  const client  = brief.clients as any

  const element = React.default.createElement(BriefPDF as any, {
    projectName:   project?.name ?? "—",
    serviceType:   project?.service_type ?? "—",
    quotedPrice:   Number(project?.quoted_price ?? 0),
    clientName:    client?.name ?? "—",
    contactPerson: client?.contact_person ?? null,
    email:         client?.email ?? null,
    phone:         client?.phone ?? null,
    location:      client?.location ?? null,
    clientReq:     brief.client_requirement_json ?? {},
    scope:         brief.scope_json ?? {},
    timeline:      brief.timeline_json ?? {},
    notes:         brief.notes_json ?? {},
    leadStatus:    brief.lead_status ?? "WARM",
    createdAt:     brief.created_at,
  })

  const buf = await renderToBuffer(element as any)

  return new NextResponse(new Uint8Array(buf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="Brief-${project?.name ?? projectId}.pdf"`,
    },
  })
}
