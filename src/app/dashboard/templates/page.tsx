import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { TemplatesPageWrapper } from "@/components/templates/TemplatesPageWrapper"

export default async function TemplatesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/auth/login")

  const { data: userData } = await supabase.from("users").select("role").eq("supabase_id", user.id).single()
  if (!["DIRECTOR", "PM"].includes(userData?.role ?? "")) redirect("/dashboard")

  const [
    { data: projects },
    { data: clients },
  ] = await Promise.all([
    supabase.from("projects").select("id, name, service_type, quoted_price, status, client_id, clients(name)").order("created_at"),
    supabase.from("clients").select("id, name").order("name"),
  ])

  return (
    <TemplatesPageWrapper
      projects={(projects ?? []) as any[]}
      clients={(clients ?? []) as any[]}
      role={userData?.role ?? "PM"}
    />
  )
}
