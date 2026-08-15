import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET(req: Request, { params }: { params: Promise<{ token: string }> }) {
  try {
    const { token } = await params;
    const supabase = await createClient()
    
    const { data: shareToken, error: tokenError } = await supabase
      .from('client_share_tokens')
      .select('*, project:projects(*, client:clients(*), project_stages(*), tasks(*), invoices(*))')
      .eq('token', token)
      .eq('is_active', true)
      .single()

    if (tokenError || !shareToken) {
      return NextResponse.json({ error: "Link not found or expired" }, { status: 404 })
    }

    return NextResponse.json({ data: shareToken })

  } catch (err) {
    console.error('Error fetching share data:', err)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
