import { createClient } from "@/lib/supabase/server"
import { ClientPortalWorkspaceClient } from "@/components/share/ClientPortalWorkspaceClient"
import { generateClientCredentials } from "@/lib/client_portal_security"

export const revalidate = 0

type Params = Promise<{ token: string }>

export default async function SharePage({ params }: { params: Params }) {
  const { token } = await params
  const supabase = await createClient()

  // 1. Fetch share token
  const { data: shareToken, error: tokenError } = await supabase
    .from("client_share_tokens")
    .select("*")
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

  // 2. Fetch project, client, stages, tasks, assets, contracts, reviews in parallel
  const [
    { data: project },
    { data: stages },
    { data: tasks },
    { data: assets },
    { data: contracts },
    { data: reviews },
  ] = await Promise.all([
    supabase.from("projects").select("*, clients(*)").eq("id", projectId).single(),
    supabase.from("project_stages").select("*").eq("project_id", projectId).order("sort_order"),
    supabase.from("tasks").select("*").eq("project_id", projectId).order("created_at"),
    supabase.from("assets").select("*").eq("project_id", projectId).order("created_at", { ascending: false }),
    supabase.from("contracts").select("*").eq("project_id", projectId).order("created_at", { ascending: false }),
    supabase.from("client_reviews").select("*").eq("project_id", projectId).order("created_at", { ascending: false }),
  ])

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
  const expectedCreds = generateClientCredentials(project.id, clientData?.id)

  return (
    <ClientPortalWorkspaceClient
      token={token}
      project={{
        id: project.id,
        name: project.name,
        service_type: project.service_type,
        status: project.status,
        deadline: project.deadline,
        quoted_price: project.quoted_price || 0,
        client: clientData,
      }}
      initialStages={stages || []}
      initialTasks={tasks || []}
      initialAssets={assets || []}
      initialContracts={contracts || []}
      initialReviews={reviews || []}
      expectedClientId={expectedCreds.clientId}
      expectedAccessCode={expectedCreds.accessCode}
    />
  )
}
