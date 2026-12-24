"use client"

import { useEffect } from "react"
import { AlertTriangle, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"

export default function SharePortalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error("Share portal error:", error)
  }, [error])

  return (
    <div className="min-h-screen bg-slate-950 text-foreground flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center shadow-2xl space-y-5">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-lg font-bold tracking-tight">Portal temporarily unavailable</h1>
          <p className="text-sm text-muted-foreground">
            We couldn&apos;t load this shared link right now. Please try again or contact your studio team.
          </p>
          {error.digest && (
            <p className="text-[11px] font-mono text-muted-foreground/70 pt-1">Ref: {error.digest}</p>
          )}
        </div>
        <Button onClick={reset} size="sm" className="gap-1.5">
          <RefreshCw className="h-3.5 w-3.5" />
          Try Again
        </Button>
      </div>
    </div>
  )
}
