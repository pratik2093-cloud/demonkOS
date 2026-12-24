"use client"

import { useEffect } from "react"
import Link from "next/link"
import { AlertTriangle, RefreshCw, Home } from "lucide-react"
import { Button, buttonVariants } from "@/components/ui/button"

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error("Dashboard route error:", error)
  }, [error])

  return (
    <div className="flex min-h-[60vh] items-center justify-center p-6">
      <div className="max-w-md w-full rounded-2xl border border-slate-800 bg-slate-900/90 p-8 text-center shadow-xl space-y-5">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-lg font-bold tracking-tight text-foreground">Unable to load this view</h2>
          <p className="text-sm text-muted-foreground">
            Something interrupted this page. You can retry without losing your studio session.
          </p>
          {error.digest && (
            <p className="text-[11px] font-mono text-muted-foreground/70 pt-1">Ref: {error.digest}</p>
          )}
        </div>
        <div className="flex items-center justify-center gap-2">
          <Button onClick={reset} size="sm" className="gap-1.5">
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </Button>
          <Link
            href="/dashboard"
            className={buttonVariants({ variant: "outline", size: "sm", className: "gap-1.5 border-slate-700" })}
          >
            <Home className="h-3.5 w-3.5" />
            Dashboard
          </Link>
        </div>
      </div>
    </div>
  )
}
