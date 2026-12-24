import { createAdminClient } from "@/lib/supabase/admin"
import { ShieldCheck, CheckCircle2, FileText, Lock } from "lucide-react"
import { ContractSignerAction } from "@/components/contracts/ContractSignerAction"
import { getMemoryDeals } from "@/lib/deals_store"
import { isSafeToken } from "@/lib/auth"

export const revalidate = 0

export default async function PublicContractSigningPage({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params
  if (!isSafeToken(token)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-100 p-4">
        <p className="text-sm text-slate-300">Invalid contract signing link.</p>
      </div>
    )
  }

  const supabase = await createAdminClient()

  let contractData: any = null

  // 1. Try fetching from Supabase 'contracts' table
  try {
    const { data: dbContract } = await supabase
      .from("contracts")
      .select("*, projects(name), clients(name, email, contact_person)")
      .eq("signing_token", token)
      .maybeSingle()

    if (dbContract) {
      contractData = dbContract
    }
  } catch (_) {}

  // 2. If not found in contracts, try fetching from Supabase 'deals' table without .or() interpolation
  if (!contractData) {
    try {
      const cleanDealId = token.replace("token-demo-", "")
      let { data: dbDeal } = await supabase
        .from("deals")
        .select("*, clients(name, email, contact_person)")
        .eq("signing_token", token)
        .maybeSingle()

      if (!dbDeal && cleanDealId) {
        const res = await supabase
          .from("deals")
          .select("*, clients(name, email, contact_person)")
          .eq("id", cleanDealId)
          .maybeSingle()
        dbDeal = res.data
      }

      if (dbDeal) {
        contractData = {
          id: dbDeal.id,
          contract_number: dbDeal.contract_number || `CNT-${dbDeal.id.slice(0, 8).toUpperCase()}`,
          title: dbDeal.title,
          status: dbDeal.deal_stage === "WON_SPAWNED" ? "SIGNED" : "SENT",
          currency: dbDeal.currency || "INR",
          total_contract_value: Number(dbDeal.target_value || 485000),
          scope_markdown: dbDeal.sow_markdown || "## Scope of Work & Deliverables\n\n- Comprehensive discovery & UX architecture\n- High-fidelity component design & interactive prototypes\n- Production handoff & technical documentation",
          terms_and_conditions: dbDeal.sop_markdown || "## Standard Legal Terms & Delivery SOP\n\n- **Payment Terms:** 40% Advance, 30% Mid-Delivery, 30% Final Handoff\n- **Revision Rounds:** Up to 3 structured revision cycles\n- **IP Transfer:** Complete intellectual property assigned upon final settlement.",
          projects: { name: dbDeal.title },
          clients: {
            name: dbDeal.clients?.name || dbDeal.client_name || "Valued Client",
            email: dbDeal.clients?.email || dbDeal.email || "",
            contact_person: dbDeal.clients?.contact_person || dbDeal.contact_person || "Client Lead",
          },
          signed_at: dbDeal.deal_stage === "WON_SPAWNED" ? (dbDeal.updated_at || new Date().toISOString()) : null,
        }
      }
    } catch (_) {}
  }

  // 3. If still not found, check memory deals store
  if (!contractData) {
    const memoryDeals = getMemoryDeals()
    const cleanId = token.replace("token-demo-", "")
    const memDeal = memoryDeals.find(d => d.signing_token === token || d.id === cleanId || d.id === token)

    if (memDeal) {
      contractData = {
        id: memDeal.id,
        contract_number: memDeal.contract_number || `CNT-DEAL-${memDeal.id.slice(0, 8).toUpperCase()}`,
        title: memDeal.title,
        status: memDeal.deal_stage === "WON_SPAWNED" ? "SIGNED" : "SENT",
        currency: memDeal.currency || "INR",
        total_contract_value: Number(memDeal.target_value || 485000),
        scope_markdown: memDeal.sow_markdown || "## Scope of Work & Deliverables\n\n- Creative Discovery & Strategic Scoping\n- Design System & Multi-Breakpoint Responsive Screens\n- Interactive Prototype & QA Handoff",
        terms_and_conditions: memDeal.sop_markdown || "## Standard Legal Terms & Delivery SOP\n\n- **Payment Milestone:** 40% Advance, 30% Milestone 2, 30% Final Handoff\n- **Revision Policy:** 3 rounds of design revision included\n- **IP Ownership:** 100% full intellectual property transfer upon final payment",
        projects: { name: memDeal.title },
        clients: {
          name: memDeal.client_name || "Valued Partner",
          email: memDeal.email || "",
          contact_person: memDeal.contact_person || "Client Signatory",
        },
        signed_at: memDeal.deal_stage === "WON_SPAWNED" ? new Date().toISOString() : null,
      }
    }
  }

  // 4. If token is completely unrecognized
  if (!contractData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-800 p-6">
        <div className="text-center max-w-md">
          <FileText className="h-12 w-12 text-slate-400 mx-auto mb-3" />
          <h1 className="text-2xl font-bold mb-2">Agreement Not Found</h1>
          <p className="text-sm text-slate-500">
            This digital contract link is invalid or has expired. Please request a refreshed agreement link from deMONK Studio.
          </p>
        </div>
      </div>
    )
  }

  const isSigned = contractData.status === "SIGNED"

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans py-12 px-4 sm:px-6 relative isolate">
      <main className="max-w-3xl mx-auto space-y-8">
        {/* Header */}
        <header className="flex items-center justify-between border-b border-slate-200 pb-6">
          <div className="flex items-center gap-2 text-primary font-bold tracking-tight">
            <div className="w-8 h-8 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-black text-sm shadow-sm">
              d
            </div>
            <span className="text-slate-900 font-bold">deMONK Studio OS</span>
          </div>
          <div className="text-right">
            <span className="text-xs font-mono font-semibold px-2.5 py-1 rounded-lg bg-slate-200 text-slate-700">
              {contractData.contract_number}
            </span>
          </div>
        </header>

        {/* Contract Card */}
        <div className="bg-white rounded-2xl p-6 sm:p-10 shadow-lg border border-slate-200 space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {contractData.title}
            </h1>
            <p className="text-xs text-slate-500 mt-1.5">
              Project: <strong className="text-slate-700">{(contractData.projects as any)?.name ?? "Client Project"}</strong> • Client: <strong className="text-slate-700">{(contractData.clients as any)?.name ?? "Valued Partner"}</strong>
            </p>
          </div>

          {/* Value & Currency Badge */}
          <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
            <span className="text-sm font-semibold text-slate-600">Total Agreed Contract Investment:</span>
            <span className="text-xl font-bold font-mono text-primary">
              {contractData.currency} {Number(contractData.total_contract_value).toLocaleString('en-IN')}
            </span>
          </div>

          {/* Scope of Work */}
          <div className="space-y-2">
            <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-500">
              Scope of Work &amp; Deliverables
            </h2>
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 text-xs sm:text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
              {contractData.scope_markdown}
            </div>
          </div>

          {/* Terms & Conditions */}
          <div className="space-y-2">
            <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-500">
              Standard Legal Terms &amp; Delivery SOP
            </h2>
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 text-xs text-slate-600 whitespace-pre-wrap leading-relaxed max-h-60 overflow-y-auto">
              {contractData.terms_and_conditions}
            </div>
          </div>

          {/* E-Signature Section */}
          {isSigned ? (
            <div className="p-6 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-3">
              <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0" />
              <div>
                <p className="text-sm font-bold text-emerald-900">Agreement Digitally Executed &amp; Locked</p>
                <p className="text-xs text-emerald-700">
                  Signed on {contractData.signed_at ? new Date(contractData.signed_at).toLocaleString([], { dateStyle: 'long', timeStyle: 'short' }) : 'Recorded'}
                </p>
              </div>
            </div>
          ) : (
            <ContractSignerAction
              contractId={contractData.id}
              contractNumber={contractData.contract_number}
              signingToken={contractData.signing_token || token}
            />
          )}
        </div>

        <footer className="text-center text-xs text-slate-400 pt-6">
          <p>Cryptographically secured and timestamped by deMONK Studio OS</p>
        </footer>
      </main>
    </div>
  )
}
