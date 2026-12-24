"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Download, X, Share2, Smartphone } from "lucide-react"

export function InstallPwaPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null)
  const [isIOS, setIsIOS] = useState(false)
  const [isStandalone, setIsStandalone] = useState(true) // default to true to avoid flash
  const [showPrompt, setShowPrompt] = useState(false)

  useEffect(() => {
    // Check if already installed / running standalone
    const isStandaloneMode =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as any).standalone === true

    queueMicrotask(() => setIsStandalone(isStandaloneMode))

    if (isStandaloneMode) return

    // Check if user dismissed recently
    const dismissedAt = localStorage.getItem("pwa_prompt_dismissed")
    if (dismissedAt && Date.now() - parseInt(dismissedAt) < 7 * 24 * 60 * 60 * 1000) {
      return
    }

    // Detect iOS
    const userAgent = window.navigator.userAgent.toLowerCase()
    const isIosDevice = /iphone|ipad|ipod/.test(userAgent)

    // Listen for beforeinstallprompt (Android / Chrome)
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e)
      setShowPrompt(true)
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstall)

    if (isIosDevice) {
      queueMicrotask(() => {
        setIsIOS(true)
        setShowPrompt(true)
      })
    }

    return () => window.removeEventListener("beforeinstallprompt", handleBeforeInstall)
  }, [])

  const handleInstallClick = async () => {
    if (!deferredPrompt) return
    deferredPrompt.prompt()
    const { outcome } = await deferredPrompt.userChoice
    if (outcome === "accepted") {
      setShowPrompt(false)
    }
    setDeferredPrompt(null)
  }

  const handleDismiss = () => {
    setShowPrompt(false)
    localStorage.setItem("pwa_prompt_dismissed", Date.now().toString())
  }

  if (isStandalone || !showPrompt) return null

  return (
    <div className="fixed bottom-16 sm:bottom-4 left-4 right-4 sm:left-auto sm:right-4 max-w-sm z-50 animate-in fade-in slide-in-from-bottom-5 duration-300">
      <div className="glass border border-primary/40 bg-slate-900/95 backdrop-blur-md rounded-2xl p-4 shadow-2xl text-foreground space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex items-center justify-center font-bold text-lg shadow-md shrink-0">
              d
            </div>
            <div>
              <h4 className="text-xs font-bold text-foreground">Install deMONK Studio OS</h4>
              <p className="text-[11px] text-muted-foreground">Fast access, offline time tracking & stopwatch</p>
            </div>
          </div>
          <button
            onClick={handleDismiss}
            className="text-muted-foreground hover:text-foreground p-1 rounded-md"
            aria-label="Dismiss"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {isIOS ? (
          <div className="text-[11px] text-slate-300 bg-slate-800/80 p-2.5 rounded-lg border border-border/40 flex items-center gap-2">
            <Share2 className="h-4 w-4 text-blue-400 shrink-0" />
            <span>Tap <strong>Share</strong> in Safari & choose <strong>&ldquo;Add to Home Screen&rdquo;</strong></span>
          </div>
        ) : (
          <div className="flex gap-2 pt-1">
            <Button
              size="sm"
              onClick={handleInstallClick}
              className="w-full h-8 text-xs font-semibold bg-primary hover:bg-primary/90 text-primary-foreground flex items-center justify-center gap-1.5 shadow-sm"
            >
              <Download className="h-3.5 w-3.5" />
              Install App
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
