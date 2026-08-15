"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import {
  FolderKanban,
  Layers,
  Calendar,
  Users,
  DollarSign,
  FolderOpen,
} from "lucide-react"

export function ProjectTabNav({ projectId }: { projectId: string }) {
  const pathname = usePathname()

  const tabs = [
    { label: "Overview",   href: `/dashboard/projects/${projectId}`,            icon: FolderKanban },
    { label: "Work",       href: `/dashboard/projects/${projectId}/tasks`,      icon: Layers },
    { label: "Timeline",   href: `/dashboard/projects/${projectId}/gantt`,      icon: Calendar },
    { label: "Client",     href: `/dashboard/projects/${projectId}/contracts`,  icon: Users },
    { label: "Finance",    href: `/dashboard/projects/${projectId}/invoicing`,  icon: DollarSign },
    { label: "Files",      href: `/dashboard/projects/${projectId}/assets`,     icon: FolderOpen },
  ]

  return (
    <div className="flex gap-1 border-b border-border/50 mb-6 overflow-x-auto">
      {tabs.map(tab => {
        const isOverview = tab.href === `/dashboard/projects/${projectId}`
        const isActive = isOverview
          ? pathname === `/dashboard/projects/${projectId}`
          : pathname.startsWith(tab.href)

        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={cn(
              "flex items-center gap-1.5 px-4 py-2 text-xs font-semibold border-b-2 transition-all whitespace-nowrap",
              isActive
                ? "border-primary text-primary font-bold shadow-sm"
                : "border-transparent text-muted-foreground hover:text-foreground hover:border-slate-700"
            )}
          >
            <tab.icon className="h-3.5 w-3.5" />
            {tab.label}
          </Link>
        )
      })}
    </div>
  )
}
