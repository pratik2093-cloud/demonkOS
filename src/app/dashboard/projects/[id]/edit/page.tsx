import { redirect, notFound } from "next/navigation"
import Link from "next/link"
import { createClient } from "@/lib/supabase/server"
import { ProjectEditor } from "@/components/projects/ProjectEditor"
import { ProjectTabNav } from "@/components/projects/ProjectTabNav"
import { ShareLinkClient } from "@/components/share/ShareLinkClient"
import { Button } from "@/components/ui/button"
import { FileDown } from "lucide-react"

export default async function EditProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login")

  // Role guard — only DIRECTOR and PM can edit projects
  const { data: userData } = await supabase.from("users").select("role").eq("supabase_id", user.id).single()
  if (!userData || !["DIRECTOR", "PM"].includes(userData.role)) redirect("/dashboard/projects")

  const [
    { data: project },
    { data: stages },
    { data: globalRates },
    { data: serviceRates },
    { data: clients },
  ] = await Promise.all([
    supabase.from("projects").select("*").eq("id", id).single(),
    supabase.from("project_stages").select("*").eq("project_id", id).order("sort_order"),
    supabase.from("global_rates").select("*").order("sort_order"),
    supabase.from("rate_cards").select("*"),
    supabase.from("clients").select("id, name").order("name"),
  ])

  if (!project) notFound()

  const serviceDefaults = Object.fromEntries(
    (serviceRates ?? []).map((r: any) => [
      r.service_type,
      {
        marginPct: Number(r.margin_pct),
        commissionPct: Number(r.commission_pct),
        negotiationBufferPct: Number(r.negotiation_buffer_pct),
      },
    ])
  )

  const initialData = {
    name: project.name,
    clientId: project.client_id ?? "",
    serviceType: project.service_type,
    profitMarginPct: Number(project.profit_margin_pct),
    commissionPct: Number(project.commission_pct),
    negotiationBufferPct: Number(project.negotiation_buffer_pct),
    useCustomPricing: project.use_custom_pricing ?? false,
    pricingLocked: project.pricing_locked ?? false,
    stages: (stages ?? []).map((s: any) => ({
      id: s.id,
      stageName: s.stage_name,
      roleName: s.role_name,
      hrsPerPerson: Number(s.hrs_per_person),
      numPeople: s.num_people,
      hourlyRate: Number(s.hourly_rate),
      templateEligible: s.template_eligible ?? false,
      hoursReductionPct: Number(s.hours_reduction_pct ?? 0),
    })),
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <ProjectTabNav projectId={id} />
        <Link href={`/api/proposals/${id}`} target="_blank" rel="noopener noreferrer">
          <Button variant="outline" size="sm" className="gap-1.5 text-xs shrink-0">
            <FileDown className="h-3.5 w-3.5" /> Proposal PDF
          </Button>
        </Link>
      </div>
      <ProjectEditor
        projectId={id}
        initialData={initialData}
        globalRates={(globalRates ?? []).map((r: any) => ({
          role_name: r.role_name,
          hourly_rate: Number(r.hourly_rate),
        }))}
        serviceDefaults={serviceDefaults}
        clients={(clients ?? []).map((c: any) => ({ id: c.id, name: c.name }))}
      />
      <ShareLinkClient projectId={id} quotedPrice={Number(project.quoted_price || 0)} />
    </div>
  )
}
