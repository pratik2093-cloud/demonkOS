"use client"

import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { LogOut } from "lucide-react"
import { NotificationBell } from "@/components/notifications/NotificationBell"
import { CommandMenu } from "@/components/common/CommandMenu"
import { ContextualAddMenu } from "@/components/common/ContextualAddMenu"

interface HeaderProps {
  userName: string
  role: string
  userEmail: string
}

const ROLE_LABELS: Record<string, { label: string; variant: "orange" | "info" | "success" | "warning" }> = {
  DIRECTOR: { label: "Director",        variant: "orange"  },
  PM:       { label: "Project Manager", variant: "info"    },
  DESIGNER: { label: "Designer",        variant: "success" },
  ENGINEER: { label: "Engineer",        variant: "warning" },
}

export function Header({ userName, role, userEmail }: HeaderProps) {
  const router = useRouter()
  const supabase = createClient()
  const roleConfig = ROLE_LABELS[role] ?? { label: role, variant: "info" as const }

  async function handleLogout() {
    await supabase.auth.signOut()
    router.push("/auth/login")
    router.refresh()
  }

  const initials = userName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2)

  return (
    <header className="relative z-40 h-14 border-b border-border/50 flex items-center justify-between px-4 sm:px-6 shrink-0 bg-background/95 backdrop-blur-md gap-3">
      {/* Left / Center — Global Command & Search (⌘K) */}
      <div className="flex items-center gap-3 flex-1 max-w-md">
        <CommandMenu />
      </div>

      {/* Right — Contextual Add, Notifications, User info */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        {/* Universal Contextual + Add */}
        <ContextualAddMenu />

        {/* Actionable Notifications */}
        <NotificationBell />

        {/* User info & Logout */}
        <div className="flex items-center gap-2.5 pl-2 border-l border-border/50">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center text-slate-950 text-xs font-black shadow-sm">
            {initials}
          </div>
          <div className="hidden md:block">
            <p className="text-xs font-bold leading-none text-foreground">{userName}</p>
            <div className="mt-1">
              <Badge variant={roleConfig.variant} className="text-[9px] px-1.5 py-0 h-3.5">
                {roleConfig.label}
              </Badge>
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={handleLogout} className="text-muted-foreground hover:text-destructive h-8 w-8">
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </header>
  )
}
