"use client"

import { useState, useEffect, useRef } from "react"
import Link from "next/link"
import { Bell, CheckCheck, AlertTriangle, Clock, Receipt, MessageSquare, Check, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

export interface NotificationItem {
  id: string
  user_id: string
  type: string
  title: string
  body: string | null
  link: string | null
  is_read: boolean
  created_at: string
}

export function NotificationBell() {
  const [isOpen, setIsOpen] = useState(false)
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [loading, setLoading] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const fetchNotifications = async () => {
    try {
      setLoading(true)
      const res = await fetch("/api/notifications")
      if (res.ok) {
        const data = await res.json()
        setNotifications(Array.isArray(data) ? data : [])
      }
    } catch (err) {
      console.error("Failed to fetch notifications", err)
    } finally {
      setLoading(false)
    }
  }

  // Trigger scan & load on mount
  useEffect(() => {
    fetch("/api/notifications/generate", { method: "POST" })
      .catch(() => {})
      .finally(() => fetchNotifications())
  }, [])

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside)
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [isOpen])

  const unreadCount = notifications.filter(n => !n.is_read).length

  const markAsRead = async (id: string) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n))
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    })
  }

  const markAllAsRead = async () => {
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })))
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAllRead: true }),
    })
  }

  const getIcon = (type: string) => {
    switch (type) {
      case "TASK_OVERDUE":
        return <Clock className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
      case "BUDGET_WARNING":
        return <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
      case "INVOICE_DUE":
        return <Receipt className="h-4 w-4 text-blue-400 shrink-0 mt-0.5" />
      case "CLIENT_FEEDBACK":
        return <MessageSquare className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
      default:
        return <Bell className="h-4 w-4 text-primary shrink-0 mt-0.5" />
    }
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setIsOpen(prev => !prev)}
        className="relative text-muted-foreground hover:text-foreground"
        aria-label="Notifications"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[9px] font-bold text-primary-foreground animate-pulse">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </Button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl z-[100] overflow-hidden animate-in fade-in zoom-in-95 duration-100 ring-1 ring-black/40">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-slate-950/90">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-foreground">Notifications</span>
              {unreadCount > 0 && (
                <Badge variant="orange" className="text-[10px] px-1.5 py-0 h-4">
                  {unreadCount} new
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={fetchNotifications}
                disabled={loading}
                className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground hover:bg-slate-800"
                title="Refresh"
              >
                <RefreshCw className={cn("h-3 w-3", loading && "animate-spin")} />
              </Button>
              {unreadCount > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={markAllAsRead}
                  className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground hover:bg-slate-800 flex items-center gap-1"
                >
                  <CheckCheck className="h-3 w-3" />
                  Mark all read
                </Button>
              )}
            </div>
          </div>

          <div className="max-h-[380px] overflow-y-auto divide-y divide-slate-800/60 bg-slate-900">
            {notifications.length === 0 ? (
              <div className="py-10 text-center text-xs text-muted-foreground">
                <Check className="h-6 w-6 text-emerald-400 mx-auto mb-2 opacity-80" />
                All caught up! No notifications.
              </div>
            ) : (
              notifications.map((item) => (
                <div
                  key={item.id}
                  className={cn(
                    "p-3.5 flex gap-3 transition-colors text-left",
                    !item.is_read ? "bg-slate-800/60 hover:bg-slate-800" : "hover:bg-slate-800/30"
                  )}
                >
                  {getIcon(item.type)}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-1">
                      <p className={cn("text-xs font-semibold leading-snug", !item.is_read ? "text-foreground" : "text-muted-foreground")}>
                        {item.title}
                      </p>
                      {!item.is_read && (
                        <button
                          onClick={() => markAsRead(item.id)}
                          className="text-[10px] text-muted-foreground hover:text-primary shrink-0 ml-1"
                          title="Mark read"
                        >
                          ●
                        </button>
                      )}
                    </div>
                    {item.body && (
                      <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-2">
                        {item.body}
                      </p>
                    )}
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-[10px] text-muted-foreground/60">
                        {new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      {item.link && (
                        <Link
                          href={item.link}
                          onClick={() => {
                            if (!item.is_read) markAsRead(item.id)
                            setIsOpen(false)
                          }}
                          className="text-[11px] font-medium text-primary hover:underline"
                        >
                          View details →
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
