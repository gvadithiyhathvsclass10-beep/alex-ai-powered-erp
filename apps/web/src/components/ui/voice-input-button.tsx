"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { Mic, MicOff, AlertCircle, RotateCcw, Volume2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { useSpeechToText } from "@/hooks/use-speech-to-text"

interface VoiceInputButtonProps {
  /** Callback when final transcript is ready */
  onTranscript?: (transcript: string) => void
  /** Callback when interim transcript updates (for live textarea display) */
  onInterim?: (transcript: string) => void
  /** Current text input value (to show voice input in textarea) */
  inputValue?: string
  /** Setter for input value (to append transcript) */
  setInputValue?: (value: string) => void
  /** Disabled state */
  disabled?: boolean
  /** Loading state (e.g., AI is responding) */
  isLoading?: boolean
  /** Custom className */
  className?: string
  /** Language for recognition */
  language?: string
  /** Tooltip text when not supported */
  unsupportedMessage?: string
  /** Show pulsing ring on mic when listening */
  showPulse?: boolean
  /** Show audio level indicator (default: true) */
  showAudioLevel?: boolean
}

/**
 * Reusable voice input button component.
 * Can be used in any chat composer or text input area.
 * 
 * The spoken text appears ONLY in the input textarea (via onInterim/onTranscript callbacks).
 * No separate yellow indicator box is rendered.
 * 
 * Usage:
 * ```tsx
 * <VoiceInputButton
 *   onTranscript={(text) => setInput(prev => prev + " " + text)}
 *   onInterim={(text) => setInput(baseText + " " + text)}
 *   inputValue={input}
 *   setInputValue={setInput}
 * />
 * ```
 */
export function VoiceInputButton({
  onTranscript,
  onInterim,
  inputValue = "",
  setInputValue,
  disabled = false,
  isLoading = false,
  className,
  language = "en-US",
  showPulse = true,
  unsupportedMessage = "Speech recognition not supported in this browser",
}: VoiceInputButtonProps) {
  // Track base text when listening starts (to restore on cancel)
  const baseTextRef = React.useRef("")

  const {
    transcript,
    interimTranscript,
    isListening,
    isSupported,
    error,
    audioLevel,
    startListening,
    stopListening,
    resetTranscript,
    retryListening,
  } = useSpeechToText({
    language,
    onResult: (text) => {
      // Final result - commit to input
      const newValue = baseTextRef.current + (baseTextRef.current ? " " : "") + text
      setInputValue?.(newValue)
      onTranscript?.(text)
    },
    onInterim: (text) => {
      // Interim result - show live in textarea
      if (setInputValue && baseTextRef.current !== undefined) {
        setInputValue(baseTextRef.current + (baseTextRef.current ? " " : "") + text)
      }
      onInterim?.(text)
    },
    continuous: false,
    interimResults: true,
    onStart: () => {
      // Remember base text when starting
      baseTextRef.current = inputValue || ""
    },
    onEnd: () => {
      baseTextRef.current = ""
    },
    onError: (err) => {
      baseTextRef.current = ""
    },
  })

  const handleClick = () => {
    if (isListening) {
      stopListening()
      // Restore base text on manual stop
      if (baseTextRef.current && setInputValue) {
        setInputValue(baseTextRef.current)
      }
    } else if (isSupported && !isLoading && !disabled) {
      startListening()
    }
  }

  return (
    <div className={cn("relative", className)}>
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant={isListening ? "destructive" : isSupported ? "outline" : "outline"}
              size="icon"
              className={cn(
                "h-10 w-10 rounded-xl transition-all relative overflow-visible",
                isListening ? "bg-destructive/10 border-destructive/20 animate-pulse" : "hover:bg-primary/10",
                !isSupported && "opacity-50 cursor-not-allowed",
                disabled && "opacity-50 cursor-not-allowed"
              )}
              onClick={handleClick}
              disabled={disabled || isLoading || (!isSupported && !isListening)}
              aria-label={isListening ? "Stop listening" : isSupported ? "Start voice input" : unsupportedMessage}
            >
              {isListening ? (
                <MicOff className="h-5 w-5" />
              ) : isSupported ? (
                <Mic className="h-5 w-5" />
              ) : (
                <MicOff className="h-5 w-5 opacity-50" />
              )}
              
              {/* Pulsing ring indicator on the button itself */}
              {isListening && showPulse && (
                <div className="absolute -inset-1.5 rounded-xl border-destructive/30 animate-pulse" aria-hidden="true" />
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top" align="center">
            {isListening ? "Stop listening" : isSupported ? "Voice input" : unsupportedMessage}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

      {/* Recognition error display - inline above the button */}
      {error && (
        <div className="absolute bottom-full left-0 right-0 mb-2 p-2 bg-red-50/90 border border-red-200/50 rounded-lg text-xs text-red-800 dark:text-red-900 flex items-center justify-between gap-2 animate-in slide-in-from-bottom-2">
          <span className="flex items-center gap-1">
            <AlertCircle className="h-3 w-3 flex-shrink-0" />
            {error}
          </span>
          <Button variant="ghost" size="icon" className="h-6 w-6" onClick={retryListening} aria-label="Retry voice input">
            <RotateCcw className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}

      {/* Audio level indicator - subtle bars on the button */}
      {isListening && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 flex items-center gap-1 px-2 py-1 bg-background border border-border rounded-lg shadow-lg">
          <div className="flex items-end gap-1 h-8">
            {[1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="w-1.5 rounded-t bg-primary/20 transition-all duration-75"
                style={{
                  height: audioLevel > (i - 1) * 0.2 ? `${Math.max(8, audioLevel * 32)}px` : "8px",
                  backgroundColor: audioLevel > i * 0.18 ? "hsl(var(--primary))" : "hsl(var(--primary) / 0.2)"
                }}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}