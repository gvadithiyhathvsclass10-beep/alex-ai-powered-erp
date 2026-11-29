"use client"

import { X, AlertCircle, RotateCcw, Settings, ExternalLink, Cpu } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

interface ErrorBannerProps {
  error: string | null
  errorCode?: string | null
  errorProvider?: string | null
  errorModel?: string | null
  healthInfo?: { provider?: string; model?: string; source?: string } | null
  onDismiss: () => void
  onRetry: () => void
  onOpenSettings: () => void
  onOpenAISettings: () => void
}

export function ErrorBanner({ 
  error, 
  errorCode, 
  errorProvider, 
  errorModel, 
  healthInfo,
  onDismiss, 
  onRetry, 
  onOpenSettings, 
  onOpenAISettings 
}: ErrorBannerProps) {
  if (!error) return null

  const isApiKeyError = error.toLowerCase().includes("api key") || 
    error.toLowerCase().includes("credential") ||
    error.toLowerCase().includes("encryption") ||
    error.toLowerCase().includes("no ai provider")

  const isMicError = error.toLowerCase().includes("microphone") ||
    error.toLowerCase().includes("permission")

  const isTimeoutError = errorCode === 'TIMEOUT' || error.toLowerCase().includes("timeout") || error.toLowerCase().includes("took too long")
  
  const isRateLimitError = errorCode === 'RATE_LIMIT_EXCEEDED' || error.toLowerCase().includes("rate limit")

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
          
          {/* Show provider/model info from health check */}
          {(healthInfo?.provider || errorProvider || errorModel) && (
            <div className="flex items-center gap-2 text-xs text-destructive/70 mt-1 mb-2">
              <Cpu className="h-3 w-3" />
              <span>
                {healthInfo?.provider || errorProvider} 
                {healthInfo?.model || errorModel ? ` • ${healthInfo?.model || errorModel}` : ''}
                {healthInfo?.source ? ` (${healthInfo?.source})` : ''}
              </span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 mt-3">
            {/* Retry button - always shown for retryable errors */}
            <Button variant="outline" size="sm" onClick={onRetry}>
              <RotateCcw className="h-3 w-3 mr-1" />
              Try Again
            </Button>
            
            {/* AI Settings link - shown for config errors */}
            {(isApiKeyError || isTimeoutError || isRateLimitError) && (
              <Button variant="secondary" size="sm" onClick={onOpenAISettings}>
                <ExternalLink className="h-3 w-3 mr-1" />
                Check AI Settings
              </Button>
            )}
            
            {/* Mic permissions link - shown for mic errors */}
            {isMicError && (
              <Button variant="secondary" size="sm" onClick={onOpenSettings}>
                <Settings className="h-3 w-3 mr-1" />
                Check Mic Permissions
              </Button>
            )}
            
            {/* Dismiss button */}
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