"use client"

import { Copy, Volume2, VolumeX, Check } from "lucide-react"
import { cn } from "@/lib/utils"
import { formatRelativeTime } from "@/lib/utils"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import type { Message } from "./types"

interface MessageBubbleProps {
  message: Message
  isStreaming?: boolean
  isSpeaking?: boolean
  speakingMessageId?: string | null
  onCopy: (text: string) => void
  onSpeak: (text: string) => void
  onStopSpeak: () => void
}

export function MessageBubble({
  message,
  isStreaming = false,
  isSpeaking,
  speakingMessageId,
  onCopy,
  onSpeak,
  onStopSpeak,
}: MessageBubbleProps) {
  const isUser = message.role === "user"
  const isSpeakingThis = isSpeaking && speakingMessageId === (message.id || message.timestamp)

  return (
    <TooltipProvider>
      <div className={cn("flex gap-3", isUser && "flex-row-reverse")}>
        <div className={cn(
          "flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium",
          isUser ? "bg-primary text-primary-foreground" : "bg-primary/10 text-primary"
        )}>
          {isUser ? (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5">
              <rect x="2" y="3" width="20" height="18" rx="2" />
              <circle cx="9" cy="9" r="1" />
              <circle cx="15" cy="9" r="1" />
              <path d="M9 15h6" />
              <path d="M9 11v-1" />
              <path d="M15 11v-1" />
            </svg>
          )}
        </div>
        <div className={cn("flex-1 max-w-[85%]", isUser ? "text-right" : "text-left")}>
          <div className={cn(
            "inline-block rounded-2xl px-4 py-2 relative",
            isUser ? "bg-primary text-primary-foreground rounded-tr-none" : "bg-muted rounded-tl-none"
          )}>
            {isStreaming ? (
              <span className="inline-block animate-pulse text-muted-foreground">▌</span>
            ) : (
              <>
                <p className="whitespace-pre-wrap break-words">{message.content}</p>
                <div className="flex items-center justify-end gap-1 mt-1 opacity-0 group-hover:opacity-100 transition-opacity absolute bottom-full right-0 mb-1">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        onClick={() => onCopy(message.content)}
                        className="p-1 rounded hover:bg-background/50 transition-colors"
                        aria-label="Copy"
                      >
                        <Copy className="h-3 w-3" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="bottom">Copy</TooltipContent>
                  </Tooltip>
                  {!isUser && (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button
                          onClick={isSpeakingThis ? onStopSpeak : () => onSpeak(message.content)}
                          className="p-1 rounded hover:bg-background/50 transition-colors"
                          aria-label={isSpeakingThis ? "Stop speaking" : "Speak this message"}
                        >
                          {isSpeakingThis ? <VolumeX className="h-3 w-3 text-red-500" /> : <Volume2 className="h-3 w-3" />}
                        </button>
                      </TooltipTrigger>
                      <TooltipContent side="bottom">{isSpeakingThis ? "Stop speaking" : "Speak"}</TooltipContent>
                    </Tooltip>
                  )}
                </div>
              </>
            )}
          </div>
          <div className="flex items-center justify-end gap-1 mt-1 text-xs text-muted-foreground">
            <span>{formatRelativeTime(message.timestamp)}</span>
            {!isStreaming && !isUser && (
              <Check className="h-3 w-3 text-green-500" aria-label="Delivered" />
            )}
          </div>
        </div>
      </div>
    </TooltipProvider>
  )
}