import { createClient } from "@/lib/supabase/server"
import { CheckCircle2, Clock, CircleDashed } from "lucide-react"
import { ClientReviewPanel } from "@/components/share/ClientReviewPanel"

export const revalidate = 0

async function getProjectData(token: string) {
  const supabase = await createClient()

  const [{ data: shareToken }, { data: reviews }] = await Promise.all([
    supabase
      .from("client_share_tokens")
      .select("*")
      .eq("token", token)
      .eq("is_active", true)
      .single(),
    supabase
      .from("client_reviews")
      .select("*")
      .eq("share_token", token)
      .order("created_at", { ascending: false }),
  ])

  if (!shareToken) return null

  const { data: project } = await supabase
    .from("projects")
    .select(`
      id, name, service_type, status, quoted_price,
      client:clients(name, industry),
      project_stages(stage_name, sort_order, progress, start_date, end_date),
      tasks(status),
      invoices(milestone_name, amount, total_amount, status, due_date)
    `)
    .eq("id", shareToken.project_id)
    .single()

  return { shareToken, project: project as any, reviews: reviews ?? [] }
}

const fmt = (num: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(num)

const StatusBadge = ({ status }: { status: string }) => {
  let color = "bg-slate-100 text-slate-700"
  if (["DONE", "PAID", "COMPLETED"].includes(status)) color = "bg-emerald-100 text-emerald-700"
  if (["IN_PROGRESS", "SENT", "ACTIVE"].includes(status)) color = "bg-blue-100 text-blue-700"
  if (["OVERDUE", "CANCELLED"].includes(status)) color = "bg-red-100 text-red-700"

  return (
    <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${color}`}>
      {status.replace(/_/g, " ")}
    </span>
  )
}

export default async function SharePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const data = await getProjectData(token)

  if (!data || !data.project) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center px-6">
          <h1 className="text-2xl font-bold text-slate-800 mb-2">Link not found</h1>
          <p className="text-slate-500">This share link is invalid or has expired.</p>
        </div>
      </div>
    )
  }

  const { shareToken, project } = data
  const client = Array.isArray(project.client) ? project.client[0] : project.client
  const tasks = project.tasks || []
  const todo = tasks.filter((t: any) => t.status === 'TODO').length
  const inProgress = tasks.filter((t: any) => t.status === 'IN_PROGRESS').length
  const done = tasks.filter((t: any) => t.status === 'DONE').length
  const progressPercent = tasks.length > 0 ? Math.round((done / tasks.length) * 100) : 0
  const stages = [...(project.project_stages || [])].sort((a: any, b: any) => a.sort_order - b.sort_order)
  const invoices = shareToken.show_financials ? (project.invoices || []) : []
  const circumference = 2 * Math.PI * 88

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 selection:bg-blue-100 font-sans !dark:bg-slate-50 !dark:text-slate-900 relative isolate">
      <div className="fixed inset-0 -z-10 bg-gradient-to-br from-blue-50 via-slate-50 to-white" />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-12 md:py-20">
        <header className="mb-16">
          <div className="flex items-center gap-2 text-blue-600 font-bold tracking-tight mb-12">
            <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold text-sm">d</div>
            <span>deMONK Studio</span>
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-3 text-sm font-medium text-slate-500 uppercase tracking-wider">
              {client?.name && <span>{client.name}</span>}
              {client?.name && <span>•</span>}
              <span>{project.service_type?.replace(/_/g, " ")}</span>
            </div>
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-slate-900">{project.name}</h1>
            <StatusBadge status={project.status} />
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
          <div className="md:col-span-2 space-y-8">
            <section className="bg-white rounded-2xl p-8 shadow-sm border border-slate-200">
              <h2 className="text-xl font-bold mb-6 text-slate-900">Project Stages</h2>
              {stages.length === 0 ? (
                <p className="text-slate-500 text-sm">No stages defined yet.</p>
              ) : (
                <div className="space-y-5">
                  {stages.map((stage: any, i: number) => (
                    <div key={i} className="space-y-2">
                      <div className="flex justify-between text-sm font-medium text-slate-700">
                        <span>{stage.stage_name}</span>
                        <span>{stage.progress ?? 0}%</span>
                      </div>
                      <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-blue-500 rounded-full transition-all duration-700"
                          style={{ width: `${stage.progress ?? 0}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="bg-white rounded-2xl p-8 shadow-sm border border-slate-200">
              <h2 className="text-xl font-bold mb-6 text-slate-900">Task Summary</h2>
              <div className="grid grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="flex items-center gap-2 text-slate-500 mb-2">
                    <CircleDashed className="w-4 h-4" />
                    <span className="text-sm font-medium">To Do</span>
                  </div>
                  <div className="text-3xl font-bold text-slate-900">{todo}</div>
                </div>
                <div className="p-4 rounded-xl bg-blue-50 border border-blue-100">
                  <div className="flex items-center gap-2 text-blue-600 mb-2">
                    <Clock className="w-4 h-4" />
                    <span className="text-sm font-medium">In Progress</span>
                  </div>
                  <div className="text-3xl font-bold text-blue-900">{inProgress}</div>
                </div>
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-100">
                  <div className="flex items-center gap-2 text-emerald-600 mb-2">
                    <CheckCircle2 className="w-4 h-4" />
                    <span className="text-sm font-medium">Done</span>
                  </div>
                  <div className="text-3xl font-bold text-emerald-900">{done}</div>
                </div>
              </div>
            </section>

            {shareToken.show_financials && invoices.length > 0 && (
              <section className="bg-white rounded-2xl p-8 shadow-sm border border-slate-200">
                <h2 className="text-xl font-bold mb-6 text-slate-900">Payment Milestones</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100">
                        <th className="pb-3 text-sm font-medium text-slate-500">Milestone</th>
                        <th className="pb-3 text-sm font-medium text-slate-500">Amount</th>
                        <th className="pb-3 text-sm font-medium text-slate-500">Due Date</th>
                        <th className="pb-3 text-sm font-medium text-slate-500">Status</th>
                      </tr>
                    </thead>
                    <tbody className="text-sm">
                      {invoices.map((inv: any, i: number) => (
                        <tr key={i} className="border-b border-slate-50 last:border-0">
                          <td className="py-4 text-slate-900 font-medium">{inv.milestone_name}</td>
                          <td className="py-4 text-slate-600">{fmt(Number(inv.total_amount || inv.amount || 0))}</td>
                          <td className="py-4 text-slate-600">
                            {inv.due_date ? new Date(inv.due_date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—"}
                          </td>
                          <td className="py-4"><StatusBadge status={inv.status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* Visual Proofing & Client Review Panel */}
            <section className="bg-white rounded-2xl p-8 shadow-sm border border-slate-200">
              <ClientReviewPanel
                projectId={project.id}
                shareToken={token}
                initialReviews={data.reviews || []}
              />
            </section>
          </div>

          <div>
            <div className="bg-white rounded-2xl p-8 shadow-sm border border-slate-200 sticky top-8">
              <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-6 text-center">
                Overall Progress
              </h3>
              <div className="relative w-48 h-48 mx-auto flex items-center justify-center">
                <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 192 192">
                  <circle cx="96" cy="96" r="88" stroke="#f1f5f9" strokeWidth="12" fill="none" />
                  <circle
                    cx="96" cy="96" r="88"
                    stroke="#3b82f6" strokeWidth="12" fill="none"
                    strokeDasharray={circumference}
                    strokeDashoffset={circumference * (1 - progressPercent / 100)}
                    strokeLinecap="round"
                    className="transition-all duration-1000 ease-out"
                  />
                </svg>
                <div className="text-center">
                  <span className="text-4xl font-extrabold text-slate-900">{progressPercent}%</span>
                  <p className="text-xs text-slate-400 mt-1">complete</p>
                </div>
              </div>
              <div className="mt-6 text-center text-sm text-slate-500">
                <span className="font-semibold text-slate-700">{done}</span> of <span className="font-semibold text-slate-700">{tasks.length}</span> tasks done
              </div>
            </div>
          </div>
        </div>

        <footer className="text-center text-sm text-slate-400 pt-8 border-t border-slate-200">
          <p>Last updated: {new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</p>
          <p className="mt-1">This is a read-only view shared by {client?.name ?? "the studio"}.</p>
          <div className="mt-6 flex justify-center opacity-40">
            <span className="font-bold tracking-tighter text-slate-800">Powered by deMONK Studio OS</span>
          </div>
        </footer>
      </main>
    </div>
  )
}
