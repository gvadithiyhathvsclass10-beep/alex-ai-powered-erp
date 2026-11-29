"use client"

import { cn } from "@/lib/utils"
import { X, AlertCircle, WifiOff, Lock, Mic, RefreshCw, ExternalLink } from "lucide-react"
import { Button } from "@/components/ui/button"

interface ErrorBannerProps {
  error: string | null
  onDismiss: () => void
  onRetry?: () => void
  onOpenSettings?: () => void
}

export function ErrorBanner({ error, onDismiss, onRetry, onOpenSettings }: ErrorBannerProps) {
  if (!error) return null

  const getErrorType = (error: string) => {
    const lowerError = error.toLowerCase()
    if (lowerError.includes("permission") || lowerError.includes("denied") || lowerError.includes("notallowed")) {
      return "permission"
    }
    if (lowerError.includes("network") || lowerError.includes("service-not-allowed")) {
      return "network"
    }
    if (lowerError.includes("no-speech") || lowerError.includes("no speech")) {
      return "no-speech"
    }
    if (lowerError.includes("microphone") || lowerError.includes("notfound") || lowerError.includes("notfounderror")) {
      return "no-mic"
    }
    if (lowerError.includes("in use") || lowerError.includes("busy") || lowerError.includes("notreadable")) {
      return "in-use"
    }
    if (lowerError.includes("https") || lowerError.includes("secure") || lowerError.includes("security")) {
      return "security"
    }
    if (lowerError.includes("api key") || lowerError.includes("unauthorized") || lowerError.includes("401") || lowerError.includes("missing")) {
      return "api-key"
    }
    return "generic"
  }

  const errorType = getErrorType(error)

  const errorConfigs: Record<string, { icon: React.ReactNode; title: string; description: string; action?: React.ReactNode }> = {
    permission: {
      icon: <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-1.586a1 1 0 00-.707.293l-2.414 2.414a6 6 0 01-1.414 2.828v.002A6 6 0 018 16a6 6 0 016 6h2.586a1 1 0 01.707.293l2.414 2.414a6 6 0 001.414 2.828v.002A6 6 0 0020 16a6 6 0 00-6-6H8a6 6 0 00-6 6v2m-2 0v2a2 2 0 002 2h12a2 2 0 002-2v-4m-4 6a2 2 0 110 4 2 2 0 010-4zm4-6a2 2 0 100-4 2 2 0 000 4z" /></svg>,
      title: "Microphone Access Denied",
      description: "Please allow microphone access in your browser settings. Click the lock icon 🔒 in the address bar → Site settings → Microphone → Allow.",
      action: (
        <Button variant="default" onClick={onRetry} className="w-full sm:w-auto">
          <svg className="mr-2 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
          Try Again
        </Button>
      ),
    },
    network: {
      icon: <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m13.414 0l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z" /></svg>,
      title: "Network Error",
      description: "Speech recognition requires an internet connection. Please check your connection and try again.",
      action: (
        <Button variant="default" onClick={onRetry} className="w-full sm:w-auto">
          <svg className="mr-2 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
          Retry
        </Button>
      ),
    },
    "no-speech": {
      icon: <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h10m-7 4l3 3m0 0l3-3m-3 3V3" /></svg>,
      title: "No Speech Detected",
      description: "I didn't catch that. Please try speaking closer to the microphone or check your microphone volume.",
      action: (
        <Button variant="default" onClick={onRetry} className="w-full sm:w-auto">
          <svg className="mr-2 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h10m-7 4l3 3m0 0l3-3m-3 3V3" /></svg>
          Try Again
        </Button>
      ),
    },
    "no-mic": {
      icon: <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h10m-7 4l3 3m0 0l3-3m-3 3V3" /></svg>,
      title: "No Microphone Found",
      description: "No microphone was detected. Please connect a microphone and try again.",
      action: null,
    },
    "in-use": {
      icon: <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h10m-7 4l3 3m0 0l3-3m-3 3V3" /></svg>,
      title: "Microphone In Use",
      description: "Your microphone is being used by another application. Please close other apps using the microphone and try again.",
      action: (
        <Button variant="default" onClick={onRetry} className="w-full sm:w-auto">
          <svg className="mr-2 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
          Try Again
        </Button>
      ),
    },
    security: {
      icon: <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>,
      title: "Secure Context Required",
      description: "Voice features require a secure context (HTTPS or localhost). Please access the app via HTTPS.",
      action: null,
    },
    "api-key": {
      icon: <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>,
      title: "AI Provider Not Configured",
      description: "No AI provider API key is configured. Please add an API key in AI Settings to use the voice assistant.",
      action: (
        <Button variant="default" onClick={onOpenSettings} className="w-full sm:w-auto">
          <svg className="mr-2 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
          Open AI Settings
        </Button>
      ),
    },
    generic: {
      icon: <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>,
      title: "Error",
      description: error,
      action: onRetry ? (
        <Button variant="default" onClick={onRetry} className="w-full sm:w-auto">
          <svg className="mr-2 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
          Try Again
        </Button>
      ) : null,
    },
  }

  const config = errorConfigs[errorType] || errorConfigs.generic

  return (
    <div className="mx-4 mb-4 p-4 rounded-xl bg-destructive/10 border border-destructive/20 animate-in slide-in-from-top-2 duration-300">
      <div className="flex gap-3">
        <div className="flex-shrink-0 p-2 rounded-lg bg-destructive/20 text-destructive">
          {config.icon}
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="font-medium text-destructive">{config.title}</h4>
          <p className="text-sm text-destructive/80 mt-1">{config.description}</p>
          {config.action && (
            <div className="mt-3">
              {config.action}
            </div>
          )}
        </div>
        <button
          onClick={onDismiss}
          className="flex-shrink-0 p-1 rounded hover:bg-destructive/10 text-destructive/50 hover:text-destructive transition-colors"
          aria-label="Dismiss error"
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  )
}