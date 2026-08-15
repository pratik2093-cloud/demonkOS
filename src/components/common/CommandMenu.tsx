"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import {
  Search,
  FolderKanban,
  CheckSquare,
  Users,
  ReceiptText,
  Clock,
  Plus,
  ArrowRight,
  Sparkles,
  Command,
  X,
  Layers,
} from "lucide-react"
import { cn } from "@/lib/utils"

interface SearchItem {
  id: string
  title: string
  subtitle?: string
  category: "PROJECTS" | "TASKS" | "CLIENTS" | "ACTIONS" | "FINANCE" | "TEAM"
  href?: string
  action?: () => void
  badge?: string
}

export function CommandMenu() {
  const [isOpen, setIsOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [selectedIndex, setSelectedIndex] = useState(0)
  const router = useRouter()

  // Pre-indexed studio items and quick actions
  const items: SearchItem[] = [
    // Quick Actions
    { id: "act-new-proj", title: "Create New Project", subtitle: "Launch 5-step scoping wizard", category: "ACTIONS", href: "/dashboard/projects/new", badge: "Action" },
    { id: "act-work", title: "Open My Work", subtitle: "View assigned tasks & active timer", category: "ACTIONS", href: "/dashboard/work", badge: "Workspace" },
    { id: "act-deals", title: "BD & Deal Flow Pipeline", subtitle: "Lead intake & SOW generator", category: "ACTIONS", href: "/dashboard/deals", badge: "Sales" },
    { id: "act-clock", title: "Team Attendance & Roster", subtitle: "Clock-in & 4-week heatmap", category: "ACTIONS", href: "/dashboard/team", badge: "HR" },
    { id: "act-finance", title: "Master Invoices & Revenue", subtitle: "Track payments, GST & expenses", category: "ACTIONS", href: "/dashboard/invoices", badge: "Finance" },
    { id: "act-templates", title: "Studio Knowledge Vault", subtitle: "Design tokens, legal clauses & SOPs", category: "ACTIONS", href: "/dashboard/templates", badge: "Vault" },

    // Projects
    { id: "p-01", title: "Moksha Web Platform", subtitle: "Digital Product UI/UX · Active", category: "PROJECTS", href: "/dashboard/projects/proj-001" },
    { id: "p-02", title: "Apex Hardware CMF", subtitle: "Industrial CAD & Prototyping · Active", category: "PROJECTS", href: "/dashboard/projects/proj-002" },
    { id: "p-03", title: "Komorebi Brand Identity", subtitle: "Branding & Packaging · Scoping", category: "PROJECTS", href: "/dashboard/projects/proj-003" },
    { id: "p-04", title: "Aura Brand Deck", subtitle: "Presentation & Motion · Review", category: "PROJECTS", href: "/dashboard/projects/proj-004" },

    // Clients
    { id: "c-01", title: "Moksha Health Tech", subtitle: "Healthcare & Wellness · LTV ₹8.5L", category: "CLIENTS", href: "/dashboard/clients" },
    { id: "c-02", title: "Apex Dynamics Pvt Ltd", subtitle: "Consumer Electronics & IoT", category: "CLIENTS", href: "/dashboard/clients" },
    { id: "c-03", title: "Komorebi Lifestyle", subtitle: "Luxury & Sustainable Goods", category: "CLIENTS", href: "/dashboard/clients" },

    // Tasks
    { id: "t-01", title: "Figma Design Tokens QC", subtitle: "Moksha Web Platform · In Progress", category: "TASKS", href: "/dashboard/work" },
    { id: "t-02", title: "High-Fidelity Dashboard Screens", subtitle: "Moksha Web Platform · Due Today", category: "TASKS", href: "/dashboard/work" },
    { id: "t-03", title: "SolidWorks Enclosure CAD Model", subtitle: "Apex Hardware CMF · In Progress", category: "TASKS", href: "/dashboard/work" },
    { id: "t-04", title: "Packaging Dieline Drafting", subtitle: "Komorebi Brand Identity · Todo", category: "TASKS", href: "/dashboard/work" },

    // Team Members
    { id: "tm-01", title: "Pratik Jagtap", subtitle: "Studio Director & Principal Designer", category: "TEAM", href: "/dashboard/team/usr-dir-01" },
    { id: "tm-02", title: "Ananya Iyer", subtitle: "Senior Product & UI/UX Designer", category: "TEAM", href: "/dashboard/team/usr-des-01" },
    { id: "tm-03", title: "Vikram Sen", subtitle: "Industrial Hardware CAD Specialist", category: "TEAM", href: "/dashboard/team/usr-cad-01" },
    { id: "tm-04", title: "Rohan Verma", subtitle: "Studio Project Manager", category: "TEAM", href: "/dashboard/team/usr-pm-01" },
  ]

  const filteredItems = items.filter(item => {
    if (!query.trim()) return true
    const q = query.toLowerCase()
    return (
      item.title.toLowerCase().includes(q) ||
      (item.subtitle && item.subtitle.toLowerCase().includes(q)) ||
      item.category.toLowerCase().includes(q)
    )
  })

  // Keyboard shortcut listener for CMD+K / CTRL+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setIsOpen(prev => !prev)
      } else if (e.key === "Escape" && isOpen) {
        setIsOpen(false)
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [isOpen])

  // Reset selection index when query changes
  useEffect(() => {
    setSelectedIndex(0)
  }, [query])

  const handleSelect = useCallback((item: SearchItem) => {
    setIsOpen(false)
    setQuery("")
    if (item.action) {
      item.action()
    } else if (item.href) {
      router.push(item.href)
    }
  }, [router])

  // Handle arrow key navigation inside modal
  const handleInputKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setSelectedIndex(prev => (prev < filteredItems.length - 1 ? prev + 1 : 0))
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setSelectedIndex(prev => (prev > 0 ? prev - 1 : filteredItems.length - 1))
    } else if (e.key === "Enter" && filteredItems[selectedIndex]) {
      e.preventDefault()
      handleSelect(filteredItems[selectedIndex])
    }
  }

  const getCategoryIcon = (category: SearchItem["category"]) => {
    switch (category) {
      case "PROJECTS":
        return <FolderKanban className="h-4 w-4 text-primary" />
      case "TASKS":
        return <CheckSquare className="h-4 w-4 text-emerald-400" />
      case "CLIENTS":
        return <Users className="h-4 w-4 text-blue-400" />
      case "ACTIONS":
        return <Sparkles className="h-4 w-4 text-amber-400" />
      case "FINANCE":
        return <ReceiptText className="h-4 w-4 text-emerald-400" />
      case "TEAM":
        return <Users className="h-4 w-4 text-purple-400" />
    }
  }

  return (
    <>
      {/* Search Trigger Button in Header */}
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-slate-700 text-muted-foreground hover:text-foreground text-xs transition-all shadow-sm group"
      >
        <Search className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
        <span className="hidden sm:inline">Search work, projects, clients...</span>
        <span className="sm:hidden">Search</span>
        <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-950 border border-slate-800 text-[10px] font-mono text-muted-foreground">
          ⌘K
        </kbd>
      </button>

      {/* COMMAND PALETTE MODAL */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="bg-slate-900 border border-slate-700/90 shadow-2xl rounded-2xl w-full max-w-xl overflow-hidden animate-scale-in">
            {/* Search Input */}
            <div className="flex items-center px-4 border-b border-slate-800 gap-3">
              <Search className="h-4 w-4 text-primary shrink-0" />
              <input
                type="text"
                autoFocus
                placeholder="Type a command or search (e.g. 'Moksha', 'Tokens', 'Create Project')..."
                value={query}
                onChange={e => setQuery(e.target.value)}
                onKeyDown={handleInputKeyDown}
                className="w-full py-3.5 text-xs bg-transparent text-foreground placeholder:text-muted-foreground outline-none font-medium"
              />
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-800 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Search Results List */}
            <div className="max-h-80 overflow-y-auto p-2 space-y-1">
              {filteredItems.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted-foreground space-y-1">
                  <p>No results found for &ldquo;{query}&rdquo;</p>
                  <p className="text-[11px] opacity-70">Try searching for a project, client, task, or team member</p>
                </div>
              ) : (
                filteredItems.map((item, idx) => {
                  const isSelected = idx === selectedIndex
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelect(item)}
                      onMouseEnter={() => setSelectedIndex(idx)}
                      className={cn(
                        "w-full text-left px-3 py-2.5 rounded-xl flex items-center justify-between gap-3 text-xs transition-colors",
                        isSelected
                          ? "bg-slate-800 text-foreground shadow-sm"
                          : "text-muted-foreground hover:bg-slate-800/50 hover:text-foreground"
                      )}
                    >
                      <div className="flex items-center gap-3 truncate">
                        <div className="p-1.5 rounded-lg bg-slate-950 border border-slate-800 shrink-0">
                          {getCategoryIcon(item.category)}
                        </div>
                        <div className="truncate">
                          <p className="font-semibold text-foreground truncate">{item.title}</p>
                          {item.subtitle && (
                            <p className="text-[10px] text-muted-foreground truncate">{item.subtitle}</p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {item.badge && (
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-primary">
                            {item.badge}
                          </span>
                        )}
                        <ArrowRight className={cn("h-3.5 w-3.5 transition-opacity", isSelected ? "opacity-100 text-primary" : "opacity-0")} />
                      </div>
                    </button>
                  )
                })
              )}
            </div>

            {/* Footer Hints */}
            <div className="px-4 py-2 bg-slate-950/70 border-t border-slate-800 flex items-center justify-between text-[10px] text-muted-foreground font-mono">
              <div className="flex items-center gap-3">
                <span><kbd className="px-1 py-0.5 rounded bg-slate-900 border border-slate-800">↑↓</kbd> navigate</span>
                <span><kbd className="px-1 py-0.5 rounded bg-slate-900 border border-slate-800">↵</kbd> select</span>
                <span><kbd className="px-1 py-0.5 rounded bg-slate-900 border border-slate-800">esc</kbd> close</span>
              </div>
              <span className="text-primary font-bold">deMONK Command</span>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
