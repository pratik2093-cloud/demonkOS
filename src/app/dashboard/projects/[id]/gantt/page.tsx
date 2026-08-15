import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { ProjectTabNav } from '@/components/projects/ProjectTabNav'
import { GanttClient } from '@/components/gantt/GanttClient'

export default async function ProjectGanttPage({ params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const resolvedParams = await params

  const { data: project } = await supabase
    .from('projects')
    .select('id, name')
    .eq('id', resolvedParams.id)
    .single()

  if (!project) redirect('/dashboard')

  const { data: stages } = await supabase
    .from('project_stages')
    .select('*')
    .eq('project_id', resolvedParams.id)
    .order('sort_order')

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight mb-2">{project.name}</h1>
        <p className="text-muted-foreground">Project Timeline & Gantt Chart</p>
      </div>

      <ProjectTabNav projectId={project.id} />

      <GanttClient 
        projectId={project.id} 
        projectName={project.name}
        stages={stages || []}
        role="admin"
      />
    </div>
  )
}
