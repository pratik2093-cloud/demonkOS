import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { Sidebar } from "@/components/layout/Sidebar"
import { Header } from "@/components/layout/Header"
import { MobileBottomNav } from "@/components/layout/MobileBottomNav"
import { InstallPwaPrompt } from "@/components/pwa/InstallPwaPrompt"
import { ServiceWorkerRegister } from "@/components/pwa/ServiceWorkerRegister"

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect("/auth/login")

  // Fetch user role from our users table
  const { data: userData } = await supabase
    .from("users")
    .select("role, name, avatar_url")
    .eq("supabase_id", user.id)
    .single()

  const role = userData?.role ?? "DESIGNER"
  const userName = userData?.name ?? user.email ?? "User"

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <Sidebar role={role} />
      <div className="flex flex-col flex-1 overflow-hidden">
        <Header userName={userName} role={role} userEmail={user.email ?? ""} />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 pb-20 md:pb-6">
          {children}
        </main>
        <MobileBottomNav />
        <InstallPwaPrompt />
        <ServiceWorkerRegister />
      </div>
    </div>
  )
}
