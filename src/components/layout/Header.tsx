"use client"

import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { LogOut } from "lucide-react"
import { NotificationBell } from "@/components/notifications/NotificationBell"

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
    <header className="h-14 border-b border-border/50 flex items-center justify-between px-6 shrink-0 bg-background/80 backdrop-blur-sm">
      {/* Left — page context (filled by children via slot in future) */}
      <div className="flex items-center gap-3">
        <span className="text-xs text-muted-foreground">deMONK Studio OS</span>
      </div>

      {/* Right — user actions */}
      <div className="flex items-center gap-3">
        {/* Notifications */}
        <NotificationBell />

        {/* User info */}
        <div className="flex items-center gap-2.5 pl-2 border-l border-border/50">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[hsl(24_100%_55%)] to-[hsl(24_80%_40%)] flex items-center justify-center text-white text-xs font-bold shadow">
            {initials}
          </div>
          <div className="hidden sm:block">
            <p className="text-sm font-medium leading-none">{userName}</p>
            <div className="mt-0.5">
              <Badge variant={roleConfig.variant} className="text-[10px] px-1.5 py-0 h-4">
                {roleConfig.label}
              </Badge>
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={handleLogout} className="text-muted-foreground hover:text-destructive">
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </header>
  )
}
