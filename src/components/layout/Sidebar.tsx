"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  FolderKanban,
  Settings,
  Clock,
  FileText,
  Users,
  BarChart3,
  BarChart2,
  Zap,
  ChevronRight,
  ReceiptText,
  BookOpen,
  CalendarDays,
  Layers,
  Shield,
  Sparkles,
} from "lucide-react"
import { cn } from "@/lib/utils"

interface NavItem {
  label: string
  href: string
  icon: React.ElementType
  directorOnly?: boolean
  pmVisible?: boolean  // visible to Director + PM
}

interface NavGroup { title: string; items: NavItem[] }

const NAV_GROUPS: NavGroup[] = [
  {
    title: "Studio",
    items: [
      { label: "Dashboard",    href: "/dashboard",              icon: LayoutDashboard },
      { label: "Projects",     href: "/dashboard/projects",     icon: FolderKanban },
      { label: "Pipeline",     href: "/dashboard/pipeline",     icon: BarChart3 },
      { label: "Time Log",     href: "/dashboard/timelog",      icon: Clock },
      { label: "Team & HR",    href: "/dashboard/team",         icon: Users },
    ],
  },
  {
    title: "Deal Pipeline & BD",
    items: [
      { label: "BD & Deal Flow", href: "/dashboard/deals",        icon: Sparkles, pmVisible: true },
      { label: "Clients CRM",    href: "/dashboard/clients",      icon: Users },
      { label: "Brief Maker",    href: "/dashboard/briefs/new",   icon: BookOpen },
      { label: "Templates",      href: "/dashboard/templates",    icon: Layers, pmVisible: true },
    ],
  },
  {
    title: "Finance",
    items: [
      { label: "Invoices",          href: "/dashboard/invoices",          icon: ReceiptText },
      { label: "Revenue Calendar",   href: "/dashboard/revenue-calendar",  icon: CalendarDays, pmVisible: true },
      { label: "Intelligence",       href: "/dashboard/intelligence",       icon: Zap, pmVisible: true },
    ],
  },
  {
    title: "Settings",
    items: [
      { label: "Rate Card",        href: "/dashboard/rate-card",    icon: Settings, directorOnly: true },
      { label: "Audit & Security", href: "/dashboard/security",     icon: Shield,   pmVisible: true },
    ],
  },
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
    <aside className="w-60 h-full flex flex-col border-r border-sidebar-border bg-sidebar shrink-0">
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-sidebar-border">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[hsl(24_100%_55%)] to-[hsl(24_80%_40%)] flex items-center justify-center shrink-0 shadow-md">
          <span className="text-white font-bold text-sm">d</span>
        </div>
        <div>
          <p className="text-[10px] text-muted-foreground leading-none">deMONK</p>
          <p className="text-sm font-semibold leading-tight">Studio OS</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 overflow-y-auto space-y-4">
        {NAV_GROUPS.map(group => {
          const visible = group.items.filter(isVisible)
          if (!visible.length) return null
          return (
            <div key={group.title}>
              <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground mb-1">
                {group.title}
              </p>
              <div className="space-y-0.5">
                {visible.map(item => {
                  const Icon = item.icon
                  const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href))
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-150 group",
                        isActive
                          ? "bg-sidebar-accent text-sidebar-accent-foreground"
                          : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                      )}
                    >
                      <Icon className={cn("h-4 w-4 shrink-0 transition-colors", isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground")} />
                      <span className="flex-1">{item.label}</span>
                      {item.directorOnly && (
                        <ChevronRight className="h-3 w-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                      )}
                    </Link>
                  )
                })}
              </div>
            </div>
          )
        })}
      </nav>

      {/* Role Badge */}
      <div className="px-4 py-4 border-t border-sidebar-border">
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-background/50">
          <div className="h-2 w-2 rounded-full bg-[hsl(142_71%_45%)] animate-pulse-slow" />
          <span className="text-xs text-muted-foreground">
            {role === "DIRECTOR" ? "Director" : role === "PM" ? "Project Manager" : role === "DESIGNER" ? "Designer" : "Engineer"}
          </span>
        </div>
      </div>
    </aside>
  )
}
