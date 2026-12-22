import { NextRequest, NextResponse } from "next/server"
import { requireRole, isUuid } from "@/lib/auth"

type Params = Promise<{ id: string }>

export async function GET(_req: NextRequest, { params }: { params: Params }) {
  const auth = await requireRole(["DIRECTOR", "PM"])
  if (!auth.ok) return auth.response
  const { supabase } = auth.ctx
  const { id } = await params
  if (!isUuid(id)) return NextResponse.json({ error: "Invalid invoice ID" }, { status: 400 })

  const { data: inv, error } = await supabase
    .from("invoices")
    .select("*, projects(name, quoted_price, client_id, clients(name, gst_number, location, contact_person, email, phone))")
    .eq("id", id)
    .single()

  if (error || !inv) return NextResponse.json({ error: "Invoice not found" }, { status: 404 })

  // Dynamically import react-pdf to avoid SSR issues
  const { renderToBuffer }  = await import("@react-pdf/renderer")
  const { InvoicePDF }      = await import("@/components/invoices/InvoicePDF")
  const React               = await import("react")

  const project = inv.projects as any
  const client  = project?.clients as any

  const element = React.default.createElement(InvoicePDF as any, {
    invoiceNumber: inv.invoice_number,
    milestoneName: inv.milestone_name,
    amount:        Number(inv.amount),
    cgst:          Number(inv.cgst),
    sgst:          Number(inv.sgst),
    igst:          Number(inv.igst),
    totalAmount:   Number(inv.total_amount),
    isInterState:  inv.is_inter_state,
    dueDate:       inv.due_date,
    projectName:   project?.name ?? "—",
    clientName:    client?.name ?? "—",
    clientGST:     client?.gst_number ?? null,
    clientLocation: client?.location ?? null,
    contactPerson: client?.contact_person ?? null,
    issueDate:     inv.created_at,
  })

  const pdfBuffer = await renderToBuffer(element as any)
  const bytes = new Uint8Array(pdfBuffer)

  return new NextResponse(bytes, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${inv.invoice_number}.pdf"`,
    },
  })
}
