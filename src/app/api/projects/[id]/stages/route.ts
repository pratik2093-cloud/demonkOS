import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { MASTER_TEMPLATES } from '@/lib/templates'
import { calculateStage } from '@/lib/pricing'
import { requireAuth, requireRole, isUuid } from '@/lib/auth'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth()
  if (!auth.ok) return auth.response
  const { supabase } = auth.ctx

  const { id: projectId } = await params
  if (!isUuid(projectId)) {
    return NextResponse.json({ error: 'Invalid project ID' }, { status: 400 })
  }

  const { data, error } = await supabase
    .from('project_stages')
    .select('*')
    .eq('project_id', projectId)
    .order('sort_order')

  if (error) {
    return NextResponse.json({ error: 'Failed to load stages' }, { status: 500 })
  }

  return NextResponse.json(data)
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(['DIRECTOR', 'PM'])
  if (!auth.ok) return auth.response
  const { supabase, role } = auth.ctx

  const { id: projectId } = await params
  if (!isUuid(projectId)) {
    return NextResponse.json({ error: 'Invalid project ID' }, { status: 400 })
  }

  const { data: project } = await supabase
    .from('projects')
    .select('pricing_locked')
    .eq('id', projectId)
    .maybeSingle()

  if (!project) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404 })
  }
  if (project.pricing_locked && role !== 'DIRECTOR') {
    return NextResponse.json({ error: 'Project pricing is locked' }, { status: 409 })
  }

  const body = await request.json().catch(() => ({}))
  const templateId = body.templateId || "tpl-web-master"

  const template = MASTER_TEMPLATES.find(t => t.id === templateId) || MASTER_TEMPLATES[0]

  const calculatedStages = template.stages.map((s, idx) => ({
    ...calculateStage({
      id: `stage-${idx}`,
      stageName: s.stageName,
      roleName: s.roleName,
      hrsPerPerson: s.hrsPerPerson,
      numPeople: s.numPeople,
      hourlyRate: s.hourlyRate,
      sortOrder: idx,
    }),
    isPreTask: s.isPreTask,
    tasks: s.tasks || [],
  }))

  const seededStages: any[] = []

  for (let i = 0; i < calculatedStages.length; i++) {
    const s = calculatedStages[i]
    const stageId = crypto.randomUUID()

    const { data: stageRow } = await supabase
      .from("project_stages")
      .insert({
        id: stageId,
        project_id: projectId,
        stage_name: s.stageName,
        role_name: s.roleName,
        hrs_per_person: s.hrsPerPerson,
        num_people: s.numPeople,
        total_hours: s.totalHours,
        hourly_rate: s.hourlyRate,
        stage_cost: s.stageCost,
        sort_order: i,
        progress: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    const targetStage = stageRow || { id: stageId, stage_name: s.stageName, role_name: s.roleName, sort_order: i, total_hours: s.totalHours, stage_cost: s.stageCost }
    seededStages.push(targetStage)

    if (s.tasks?.length) {
      for (let j = 0; j < s.tasks.length; j++) {
        const t = s.tasks[j]
        const taskId = crypto.randomUUID()

        const { data: taskRow } = await supabase
          .from("tasks")
          .insert({
            id: taskId,
            project_id: projectId,
            stage_id: targetStage.id,
            name: t.name,
            description: t.description || "",
            status: "TODO",
            priority: t.priority || "P2",
            estimated_hours: t.estimatedHours || 8,
            sort_order: j,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .select("id")
          .single()

        const targetTaskId = taskRow?.id || taskId

        if (t.subtasks?.length) {
          for (let k = 0; k < t.subtasks.length; k++) {
            await supabase.from("subtasks").insert({
              id: crypto.randomUUID(),
              task_id: targetTaskId,
              project_id: projectId,
              name: t.subtasks[k],
              status: "TODO",
              estimated_hours: 2,
              sort_order: k,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            })
          }
        }
      }
    }
  }

  return NextResponse.json({ success: true, stages: seededStages })
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(['DIRECTOR', 'PM'])
  if (!auth.ok) return auth.response
  const { supabase } = auth.ctx

  const { id: projectId } = await params
  if (!isUuid(projectId)) {
    return NextResponse.json({ error: 'Invalid project ID' }, { status: 400 })
  }

  try {
    const body = await request.json()

    // Handle batch auto-scheduling update
    if (Array.isArray(body.stages)) {
      const updatedList = []
      for (const item of body.stages) {
        const { data } = await supabase
          .from('project_stages')
          .update({
            start_date: item.startDate || item.start_date || null,
            end_date: item.endDate || item.end_date || null,
            progress: item.progress !== undefined ? item.progress : 0,
            updated_at: new Date().toISOString()
          })
          .eq('id', item.id)
          .eq('project_id', projectId)
          .select()
          .single()
        if (data) updatedList.push(data)
      }
      return NextResponse.json(updatedList)
    }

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
      .eq('project_id', projectId)
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: "Internal server error" }, { status: 500 })
    }

    return NextResponse.json(data)
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Internal server error' }, { status: 500 })
  }
}
