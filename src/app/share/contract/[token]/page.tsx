import { createClient } from "@/lib/supabase/server"
import { ShieldCheck, CheckCircle2, FileText, Lock } from "lucide-react"
import { ContractSignerAction } from "@/components/contracts/ContractSignerAction"

export const revalidate = 0

export default async function PublicContractSigningPage({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params
  const supabase = await createClient()

  const { data: contract } = await supabase
    .from("contracts")
    .select("*, projects(name), clients(name, email, contact_person)")
    .eq("signing_token", token)
    .single()

  if (!contract) {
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

  const isSigned = contract.status === "SIGNED"

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans py-12 px-4 sm:px-6 relative isolate">
      <main className="max-w-3xl mx-auto space-y-8">
        {/* Header */}
        <header className="flex items-center justify-between border-b border-slate-200 pb-6">
          <div className="flex items-center gap-2 text-blue-600 font-bold tracking-tight">
            <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold text-sm">d</div>
            <span className="text-slate-900">deMONK Studio</span>
          </div>
          <div className="text-right">
            <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-slate-200 text-slate-700">
              {contract.contract_number}
            </span>
          </div>
        </header>

        {/* Contract Card */}
        <div className="bg-white rounded-2xl p-6 sm:p-10 shadow-sm border border-slate-200 space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {contract.title}
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Project: {(contract.projects as any)?.name ?? "Client Project"} • Client: {(contract.clients as any)?.name ?? "Valued Partner"}
            </p>
          </div>

          {/* Value & Currency Badge */}
          <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
            <span className="text-sm font-medium text-slate-600">Total Agreed Contract Value:</span>
            <span className="text-xl font-bold font-mono text-blue-600">
              {contract.currency} {Number(contract.total_contract_value).toLocaleString('en-IN')}
            </span>
          </div>

          {/* Scope of Work */}
          <div className="space-y-2">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">Scope of Work & Deliverables</h2>
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 text-xs sm:text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
              {contract.scope_markdown}
            </div>
          </div>

          {/* Terms & Conditions */}
          <div className="space-y-2">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">Standard Legal Terms & IP Policy</h2>
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 text-xs text-slate-600 whitespace-pre-wrap leading-relaxed max-h-60 overflow-y-auto">
              {contract.terms_and_conditions}
            </div>
          </div>

          {/* E-Signature Section */}
          {isSigned ? (
            <div className="p-6 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-3">
              <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0" />
              <div>
                <p className="text-sm font-bold text-emerald-900">Agreement Digitally Executed & Locked</p>
                <p className="text-xs text-emerald-700">
                  Signed on {new Date(contract.signed_at).toLocaleString([], { dateStyle: 'long', timeStyle: 'short' })}
                </p>
              </div>
            </div>
          ) : (
            <ContractSignerAction
              contractId={contract.id}
              contractNumber={contract.contract_number}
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
