"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Home, CheckSquare, FolderKanban, Users, Shield } from "lucide-react"
import { cn } from "@/lib/utils"

export function MobileBottomNav() {
  const pathname = usePathname()

  const navItems = [
    { label: "Home",     href: "/dashboard",          icon: Home },
    { label: "Work",     href: "/dashboard/work",     icon: CheckSquare },
    { label: "Projects", href: "/dashboard/projects", icon: FolderKanban },
    { label: "Clients",  href: "/dashboard/clients",  icon: Users },
    { label: "Team",     href: "/dashboard/team",     icon: Shield },
  ]

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-slate-950/95 backdrop-blur-lg border-t border-slate-800 px-2 py-1.5 safe-area-pb">
      <div className="flex items-center justify-around">
        {navItems.map(item => {
          const isActive =
            item.href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname.startsWith(item.href)

          const Icon = item.icon

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center py-1 px-3 rounded-xl transition-all duration-150",
                isActive
                  ? "text-primary font-bold scale-105"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <div className="relative">
                <Icon className="h-5 w-5" />
                {isActive && (
                  <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                )}
              </div>
              <span className="text-[10px] mt-0.5 tracking-tight font-medium">{item.label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
