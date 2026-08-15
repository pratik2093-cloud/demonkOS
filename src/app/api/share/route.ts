import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import crypto from "crypto"

export async function POST(req: Request) {
  try {
    const supabase = await createClient()
    const { data: { session } } = await supabase.auth.getSession()

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { projectId, showFinancials = false, regenerate = false } = await req.json()

    if (!projectId) {
      return NextResponse.json({ error: "Project ID is required" }, { status: 400 })
    }

    const { data: existingToken, error: checkError } = await supabase
      .from('client_share_tokens')
      .select('*')
      .eq('project_id', projectId)
      .eq('is_active', true)
      .single()

    if (checkError && checkError.code !== 'PGRST116') {
      console.error('Error checking existing token:', checkError)
      return NextResponse.json({ error: "Database error" }, { status: 500 })
    }

    if (existingToken && !regenerate) {
      if (existingToken.show_financials !== showFinancials) {
        await supabase
          .from('client_share_tokens')
          .update({
             show_financials: showFinancials,
             updated_at: new Date().toISOString()
          })
          .eq('id', existingToken.id)
      }
      return NextResponse.json({ 
        token: existingToken.token, 
        url: `/share/${existingToken.token}` 
      })
    }

    if (existingToken && regenerate) {
      await supabase
        .from('client_share_tokens')
        .update({ is_active: false, updated_at: new Date().toISOString() })
        .eq('id', existingToken.id)
    }

    const token = crypto.randomUUID().toString()
    const newId = crypto.randomUUID().toString()
    
    const { error: insertError } = await supabase
      .from('client_share_tokens')
      .insert({
        id: newId,
        project_id: projectId,
        token: token,
        is_active: true,
        show_financials: showFinancials,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })

    if (insertError) {
      console.error('Error creating token:', insertError)
      return NextResponse.json({ error: "Database error" }, { status: 500 })
    }

    return NextResponse.json({ token, url: `/share/${token}` })

  } catch (err) {
    console.error('Error in share link generation:', err)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
