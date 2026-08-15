"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { Settings, ListTodo, Clock, CheckCircle2, ReceiptText, FolderOpen, GanttChartSquare, Receipt, CalendarRange, MessageSquareQuote, Package, FileSignature } from "lucide-react"

export function ProjectTabNav({ projectId }: { projectId: string }) {
  const pathname = usePathname()

  const tabs = [
    { label: "Edit / Pricing", href: `/dashboard/projects/${projectId}/edit`,        icon: Settings },
    { label: "Tasks",          href: `/dashboard/projects/${projectId}/tasks`,        icon: ListTodo },
    { label: "Assets",         href: `/dashboard/projects/${projectId}/assets`,       icon: FolderOpen },
    { label: "Gantt",          href: `/dashboard/projects/${projectId}/gantt`,        icon: GanttChartSquare },
    { label: "Retainer",       href: `/dashboard/projects/${projectId}/retainer`,     icon: CalendarRange },
    { label: "Procurement",    href: `/dashboard/projects/${projectId}/procurement`,  icon: Package },
    { label: "Contracts",      href: `/dashboard/projects/${projectId}/contracts`,    icon: FileSignature },
    { label: "Karma",          href: `/dashboard/projects/${projectId}/karma`,        icon: CheckCircle2 },
    { label: "Invoicing",      href: `/dashboard/projects/${projectId}/invoicing`,    icon: ReceiptText },
    { label: "Expenses",       href: `/dashboard/projects/${projectId}/expenses`,     icon: Receipt },
    { label: "Feedback",       href: `/dashboard/projects/${projectId}/feedback`,     icon: MessageSquareQuote },
    { label: "Log Time",       href: `/dashboard/timelog?projectId=${projectId}`,     icon: Clock },
  ]

  return (
    <div className="flex gap-1 border-b border-border/50 mb-6">
      {tabs.map(tab => {
        const isActive = pathname.startsWith(tab.href.split("?")[0])
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={cn(
              "flex items-center gap-1.5 px-4 py-2 text-sm font-medium border-b-2 transition-colors",
              isActive
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground hover:border-border"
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
