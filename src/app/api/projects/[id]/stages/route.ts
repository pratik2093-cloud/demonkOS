import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const supabase = await createClient()

  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const resolvedParams = await params

  const { data, error } = await supabase
    .from('project_stages')
    .select('*')
    .eq('project_id', resolvedParams.id)
    .order('sort_order')

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json(data)
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const supabase = await createClient()

  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const resolvedParams = await params

  try {
    const body = await request.json()
    const { stageId, startDate, endDate, progress } = body

    if (!stageId) {
      return NextResponse.json({ error: 'Missing stageId' }, { status: 400 })
    }

    const { data, error } = await supabase
      .from('project_stages')
      .update({
        start_date: startDate || null,
        end_date: endDate || null,
        progress: progress !== undefined ? progress : null,
        updated_at: new Date().toISOString()
      })
      .eq('id', stageId)
      .eq('project_id', resolvedParams.id)
      .select()
      .single()

    if (error) {
      throw error
    }

    return NextResponse.json(data)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
