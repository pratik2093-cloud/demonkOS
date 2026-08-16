"use client"

import { useState, useRef, useEffect } from "react"
import { useRouter } from "next/navigation"
import {
  Plus,
  FolderKanban,
  CheckSquare,
  ReceiptText,
  Users,
  Calendar,
  Layers,
  Sparkles,
  DollarSign,
  ChevronDown,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export type AddContextType = "GLOBAL" | "PROJECT" | "CLIENT" | "TEAM" | "FINANCE"

interface AddActionItem {
  label: string
  icon: React.ElementType
  type: string
  desc?: string
  url?: string
}

interface Props {
  context?: AddContextType
  projectId?: string
  clientId?: string
  className?: string
  onActionClick?: (actionType: string) => void
}

export function ContextualAddMenu({
  context = "GLOBAL",
  projectId,
  clientId,
  className,
  onActionClick,
}: Props) {
  const [isOpen, setIsOpen] = useState(false)
  const router = useRouter()
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const handleTrigger = (actionType: string, fallbackUrl?: string) => {
    setIsOpen(false)
    if (onActionClick) {
      onActionClick(actionType)
    } else if (fallbackUrl) {
      router.push(fallbackUrl)
    }
  }

  // Define actions based on context
  const getActions = (): AddActionItem[] => {
    switch (context) {
      case "PROJECT":
        return [
          { label: "New Task", icon: CheckSquare, type: "ADD_TASK", desc: "Add task to current stage" },
          { label: "Draft Change Request", icon: Layers, type: "ADD_CR", desc: "Quantify scope variance & cost" },
          { label: "Log Project Risk", icon: Sparkles, type: "ADD_RISK", desc: "Track delivery friction & mitigation" },
          { label: "Record Decision", icon: CheckSquare, type: "ADD_DECISION", desc: "Log architectural rationale" },
          { label: "Record Expense", icon: DollarSign, type: "ADD_EXPENSE", desc: "Log vendor or prototype bill" },
          { label: "Create Invoice", icon: ReceiptText, type: "ADD_INVOICE", desc: "Generate client milestone invoice" },
        ]
      case "CLIENT":
        return [
          { label: "New Deal / Brief", icon: Sparkles, type: "ADD_DEAL", desc: "Start 5-step BD scoping flow", url: "/dashboard/deals" },
          { label: "Spawn Project", icon: FolderKanban, type: "ADD_PROJECT", desc: "Launch new project wizard", url: "/dashboard/projects/new" },
        ]
      case "TEAM":
        return [
          { label: "Register Member", icon: Users, type: "ADD_MEMBER", desc: "Add team designer or engineer" },
          { label: "Submit Leave", icon: Calendar, type: "APPLY_LEAVE", desc: "Request planned time off" },
        ]
      case "FINANCE":
        return [
          { label: "Create Invoice", icon: ReceiptText, type: "NEW_INVOICE", desc: "Draft milestone invoice" },
          { label: "Log Expense", icon: DollarSign, type: "NEW_EXPENSE", desc: "Record project cost" },
        ]
      default:
        return [
          { label: "New Project", icon: FolderKanban, type: "NEW_PROJECT", desc: "Create project with blueprint", url: "/dashboard/projects/new" },
          { label: "New Task", icon: CheckSquare, type: "NEW_TASK", desc: "Add work deliverable", url: "/dashboard/work" },
          { label: "New Deal / Brief", icon: Sparkles, type: "NEW_DEAL", desc: "Launch BD scoping pipeline", url: "/dashboard/deals" },
          { label: "Log Time", icon: Calendar, type: "LOG_TIME", desc: "Open rapid stopwatch", url: "/dashboard/work" },
        ]
    }
  }

  const actions = getActions()

  return (
    <div className={cn("relative inline-block text-left", className)} ref={menuRef}>
      <Button
        size="sm"
        onClick={() => setIsOpen(!isOpen)}
        className="h-8 px-3 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs flex items-center gap-1.5 shadow-md"
      >
        <Plus className="h-3.5 w-3.5" />
        <span>Add</span>
        <ChevronDown className={cn("h-3 w-3 transition-transform", isOpen && "rotate-180")} />
      </Button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl p-1.5 z-[100] ring-1 ring-black/40 animate-scale-in">
          <div className="space-y-0.5">
            {actions.map((act, i) => {
              const Icon = act.icon
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => handleTrigger(act.type, act.url)}
                  className="w-full text-left px-3 py-2 rounded-xl text-xs flex items-center gap-2.5 text-muted-foreground hover:text-foreground hover:bg-slate-800 transition-colors group"
                >
                  <div className="p-1.5 rounded-lg bg-slate-950 border border-slate-800 text-primary group-hover:scale-105 transition-transform shrink-0">
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                  <div>
                    <span className="font-bold text-foreground block">{act.label}</span>
                    {act.desc && <span className="text-[10px] text-muted-foreground block">{act.desc}</span>}
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
