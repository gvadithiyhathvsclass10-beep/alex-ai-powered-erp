"use client"

import { X, AlertCircle, RotateCcw, Settings } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

interface ErrorBannerProps {
  error: string | null
  onDismiss: () => void
  onRetry: () => void
  onOpenSettings: () => void
}

export function ErrorBanner({ error, onDismiss, onRetry, onOpenSettings }: ErrorBannerProps) {
  if (!error) return null

  const isApiKeyError = error.toLowerCase().includes("api key") || 
    error.toLowerCase().includes("credential") ||
    error.toLowerCase().includes("encryption") ||
    error.toLowerCase().includes("no ai provider")

  const isMicError = error.toLowerCase().includes("microphone") ||
    error.toLowerCase().includes("permission")

  return (
    <div className={cn(
      "animate-in slide-in-from-top-2",
      "border border-destructive/20 bg-destructive/10 text-destructive"
    )}>
      <div className="flex items-start gap-3 p-4">
        <AlertCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium mb-2">Voice Assistant Error</p>
          <p className="text-sm text-destructive/90">{error}</p>
          <div className="flex flex-wrap items-center gap-2 mt-3">
            <Button variant="outline" size="sm" onClick={onRetry}>
              <RotateCcw className="h-3 w-3 mr-1" />
              Try Again
            </Button>
            {isApiKeyError && (
              <Button variant="secondary" size="sm" onClick={onOpenSettings}>
                <Settings className="h-3 w-3 mr-1" />
                Open AI Settings
              </Button>
            )}
            {isMicError && (
              <Button variant="secondary" size="sm" onClick={onOpenSettings}>
                <Settings className="h-3 w-3 mr-1" />
                Check Mic Permissions
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={onDismiss}>
              <X className="h-3 w-3" />
              Dismiss
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}