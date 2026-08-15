"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  Home,
  CheckSquare,
  FolderKanban,
  Users,
  Shield,
  ReceiptText,
  Sparkles,
  Layers,
  Search,
} from "lucide-react"
import { cn } from "@/lib/utils"

interface NavItem {
  label: string
  href: string
  icon: React.ElementType
  badge?: string
  directorOnly?: boolean
  pmVisible?: boolean
}

const PRIMARY_NAV_ITEMS: NavItem[] = [
  { label: "Home",     href: "/dashboard",          icon: Home },
  { label: "Work",     href: "/dashboard/work",     icon: CheckSquare, badge: "Daily" },
  { label: "Projects", href: "/dashboard/projects", icon: FolderKanban },
  { label: "Clients",  href: "/dashboard/clients",  icon: Users },
  { label: "Team",     href: "/dashboard/team",     icon: Shield },
  { label: "Finance",  href: "/dashboard/invoices", icon: ReceiptText, pmVisible: true },
]

interface SidebarProps { role: string }

export function Sidebar({ role }: SidebarProps) {
  const pathname = usePathname()
  const isDirector = role === "DIRECTOR"
  const isPM       = role === "PM"

  const isVisible = (item: NavItem) => {
    if (item.directorOnly && !isDirector) return false
    if (item.pmVisible && !isDirector && !isPM) return false
    return true
  }

  return (
    <aside className="w-56 h-full flex flex-col border-r border-sidebar-border bg-sidebar shrink-0 select-none">
      {/* Studio Brand Logo */}
      <div className="flex items-center gap-3 px-5 py-4 border-b border-sidebar-border">
        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center shrink-0 shadow-md">
          <span className="text-slate-950 font-black text-sm">d</span>
        </div>
        <div>
          <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-mono">deMONK</p>
          <p className="text-sm font-bold text-foreground leading-tight">Studio OS</p>
        </div>
      </div>

      {/* Minimal Work-Centric Primary Navigation */}
      <nav className="flex-1 px-3 py-4 overflow-y-auto space-y-1">
        <p className="px-3 py-1 text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
          Workspace
        </p>

        {PRIMARY_NAV_ITEMS.filter(isVisible).map(item => {
          const Icon = item.icon
          const isActive =
            item.href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname.startsWith(item.href)

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all group",
                isActive
                  ? "bg-primary text-primary-foreground shadow-sm font-bold"
                  : "text-muted-foreground hover:bg-slate-800/60 hover:text-foreground"
              )}
            >
              <div className="flex items-center gap-2.5">
                <Icon className={cn("h-4 w-4 shrink-0 transition-colors", isActive ? "text-primary-foreground" : "text-muted-foreground group-hover:text-foreground")} />
                <span>{item.label}</span>
              </div>

              {item.badge && !isActive && (
                <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-slate-900 text-amber-400 border border-slate-800">
                  {item.badge}
                </span>
              )}
            </Link>
          )
        })}
      </nav>

      {/* Role Badge Footer */}
      <div className="px-4 py-3 border-t border-sidebar-border">
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-950/60 border border-slate-800/60">
          <div className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-xs text-muted-foreground font-medium truncate">
            {role === "DIRECTOR" ? "Director" : role === "PM" ? "Project Manager" : role === "DESIGNER" ? "Designer" : "Engineer"}
          </span>
        </div>
      </div>
    </aside>
  )
}
