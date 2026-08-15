import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { generateClientCredentials, verifyClientCredentials } from "@/lib/client_portal_security"

export async function POST(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  try {
    const { token } = await params
    const body = await req.json()
    const { clientId, accessCode } = body

    if (!clientId || !accessCode) {
      return NextResponse.json({ error: "Client ID and Password are required" }, { status: 400 })
    }

    const supabase = await createClient()

    const { data: shareToken, error: tokenError } = await supabase
      .from("client_share_tokens")
      .select("*, project:projects(*, client:clients(*))")
      .eq("token", token)
      .eq("is_active", true)
      .single()

    if (tokenError || !shareToken) {
      return NextResponse.json({ error: "Invalid or expired portal link" }, { status: 404 })
    }

    const projectId = shareToken.project_id
    const clientData = Array.isArray(shareToken.project?.client)
      ? shareToken.project?.client[0]
      : shareToken.project?.client

    const isValid = verifyClientCredentials(projectId, clientId, accessCode, clientData?.id)

    if (!isValid) {
      return NextResponse.json(
        { error: "Invalid Client ID or Password. Please check credentials provided by your studio team." },
        { status: 401 }
      )
    }

    const credentials = generateClientCredentials(projectId, clientData?.id)

    return NextResponse.json({
      success: true,
      credentials: {
        clientId: credentials.clientId,
        projectName: shareToken.project?.name,
        clientName: clientData?.name,
      },
    })
  } catch (err: any) {
    console.error("Error authenticating client portal:", err)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
