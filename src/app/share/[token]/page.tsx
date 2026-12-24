import { cookies } from "next/headers"
import { createAdminClient } from "@/lib/supabase/admin"
import { createClient } from "@/lib/supabase/server"
import { ClientPortalWorkspaceClient } from "@/components/share/ClientPortalWorkspaceClient"
import { PORTAL_COOKIE_NAME, verifyPortalSessionToken } from "@/lib/client_portal_security"
import { isSafeToken } from "@/lib/auth"

export const revalidate = 0

type Params = Promise<{ token: string }>

export default async function SharePage({ params }: { params: Params }) {
  const { token } = await params
  if (!isSafeToken(token)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-100 p-4">
        <div className="max-w-md w-full text-center space-y-3 p-8 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl">
          <div className="w-12 h-12 rounded-xl bg-red-500/20 text-red-400 flex items-center justify-center font-bold text-lg mx-auto">
            !
          </div>
          <h1 className="text-xl font-bold text-white">Invalid Client Portal Link</h1>
          <p className="text-xs text-slate-400">
            This project share link is malformed or invalid. Please contact your deMONK Studio Director for a valid link.
          </p>
        </div>
      </div>
    )
  }

  const admin = await createAdminClient()

  // 1. Fetch share token via server-side admin client (no anon RLS required)
  const { data: shareToken, error: tokenError } = await admin
    .from("client_share_tokens")
    .select("id, project_id, show_financials, is_active")
    .eq("token", token)
    .eq("is_active", true)
    .maybeSingle()

  if (tokenError || !shareToken) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-100 p-4">
        <div className="max-w-md w-full text-center space-y-3 p-8 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl">
          <div className="w-12 h-12 rounded-xl bg-red-500/20 text-red-400 flex items-center justify-center font-bold text-lg mx-auto">
            !
          </div>
          <h1 className="text-xl font-bold text-white">Client Portal Link Expired</h1>
          <p className="text-xs text-slate-400">
            This project share link is either inactive or has expired. Please contact your deMONK Studio Director for an updated access link.
          </p>
        </div>
      </div>
    )
  }

  const projectId = shareToken.project_id

  // 2. Check if caller is verified (either HttpOnly portal session cookie OR authenticated studio member)
  const cookieStore = await cookies()
  const portalSession = verifyPortalSessionToken(cookieStore.get(PORTAL_COOKIE_NAME)?.value, token)
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const isAuthorized = Boolean(portalSession || user)

  // Always fetch minimal non-sensitive header info for the login gate
  const { data: project } = await admin
    .from("projects")
    .select("id, name, service_type, status, deadline, quoted_price, clients(id, name)")
    .eq("id", projectId)
    .maybeSingle()

  if (!project) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-100 p-4">
        <div className="max-w-md w-full text-center space-y-3 p-8 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl">
          <h1 className="text-xl font-bold text-white">Project Not Found</h1>
          <p className="text-xs text-slate-400">The requested studio project could not be located.</p>
        </div>
      </div>
    )
  }

  const clientData = Array.isArray(project.clients) ? project.clients[0] : project.clients

  // Only load project deliverables, contracts, assets, and reviews AFTER verification
  let stages: any[] = []
  let tasks: any[] = []
  let assets: any[] = []
  let contracts: any[] = []
  let reviews: any[] = []

  if (isAuthorized) {
    const [
      stagesRes,
      tasksRes,
      assetsRes,
      contractsRes,
      reviewsRes,
    ] = await Promise.all([
      admin.from("project_stages").select("id, stage_name, sort_order, progress, start_date, end_date").eq("project_id", projectId).order("sort_order"),
      admin.from("tasks").select("id, name, status, priority, stage_id").eq("project_id", projectId).order("created_at"),
      admin.from("assets").select("*").eq("project_id", projectId).order("created_at", { ascending: false }),
      admin.from("contracts").select("*").eq("project_id", projectId).order("created_at", { ascending: false }),
      admin.from("client_reviews").select("*").eq("project_id", projectId).order("created_at", { ascending: false }),
    ])
    stages = stagesRes.data || []
    tasks = tasksRes.data || []
    assets = assetsRes.data || []
    contracts = contractsRes.data || []
    reviews = reviewsRes.data || []
  }

  return (
    <ClientPortalWorkspaceClient
      token={token}
      initialAuthenticated={isAuthorized}
      project={{
        id: project.id,
        name: project.name,
        service_type: project.service_type,
        status: project.status,
        deadline: project.deadline,
        quoted_price: isAuthorized && shareToken.show_financials ? (project.quoted_price || 0) : 0,
        client: isAuthorized ? clientData : { id: clientData?.id || "", name: clientData?.name || "Client" },
      }}
      initialStages={stages}
      initialTasks={tasks}
      initialAssets={assets}
      initialContracts={contracts}
      initialReviews={reviews}
    />
  )
}
