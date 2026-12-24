import { NextRequest, NextResponse } from "next/server"
import { requireRole, isUuid } from "@/lib/auth"

type Params = Promise<{ projectId: string }>

export async function GET(_req: NextRequest, { params }: { params: Params }) {
  const auth = await requireRole(["DIRECTOR", "PM"])
  if (!auth.ok) return auth.response
  const { supabase } = auth.ctx
  const { projectId } = await params
  if (!isUuid(projectId)) return NextResponse.json({ error: "Invalid project ID" }, { status: 400 })

  // Fetch project + stages + invoices (for timeline/pricing)
  const [
    { data: project },
    { data: stages },
    { data: invoices },
  ] = await Promise.all([
    supabase.from("projects")
      .select("id, name, service_type, quoted_price, floor_price, start_date, end_date, clients(name, contact_person, location)")
      .eq("id", projectId)
      .single(),
    supabase.from("project_stages")
      .select("id, stage_name, role_name, hrs_per_person, num_people, hourly_rate, sort_order")
      .eq("project_id", projectId)
      .order("sort_order"),
    supabase.from("invoices")
      .select("milestone_name, amount, total_amount, status, due_date")
      .eq("project_id", projectId)
      .order("created_at"),
  ])

  if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 })

  // Dynamic import react-pdf
  const { renderToBuffer } = await import("@react-pdf/renderer")
  const { ProposalPDF }    = await import("@/components/proposals/ProposalPDF")
  const React              = await import("react")

  const client = (project as any).clients as any

  const element = React.default.createElement(ProposalPDF as any, {
    projectName:  project.name,
    clientName:   client?.name ?? "—",
    contactPerson: client?.contact_person ?? null,
    location:     client?.location ?? null,
    serviceType:  String(project.service_type).replace(/_/g, " "),
    stages:       (stages ?? []).map((s: any) => ({ name: s.stage_name })),
    invoices:     (invoices ?? []).map((inv: any) => ({
      milestone: inv.milestone_name,
      amount:    Number(inv.total_amount),
    })),
    startDate:    project.start_date,
    endDate:      project.end_date,
    quotedPrice:  Number(project.quoted_price),
    generatedAt:  new Date().toISOString(),
  })

  const pdfBuffer = await renderToBuffer(element as any)
  const bytes = new Uint8Array(pdfBuffer)

  const filename = `Proposal_${project.name.replace(/\s+/g, "_")}.pdf`
  return new NextResponse(bytes, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  })
}
