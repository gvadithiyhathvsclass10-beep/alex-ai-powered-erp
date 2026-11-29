"use client"

import { useState } from "react"
import { cn } from "@/lib/utils"
import { Copy, Volume2, VolumeX, CheckCircle2, Loader2 } from "lucide-react"
import { formatRelativeTime } from "@/lib/utils"
import type { Message } from "./types"
import { stripMarkdownForSpeech } from "@/lib/voice/speech-helpers"

interface MessageBubbleProps {
  message: Message
  isStreaming?: boolean
  isSpeaking: boolean
  speakingMessageId?: string
  onCopy: (text: string) => void
  onSpeak: (text: string, messageId: string) => void
  onStopSpeak: () => void
}

export function MessageBubble({ 
  message, 
  isStreaming = false, 
  isSpeaking = false,
  speakingMessageId,
  onCopy, 
  onSpeak, 
  onStopSpeak 
}: MessageBubbleProps) {
  const isUser = message.role === "user"
  const thisIsSpeaking = isSpeaking && speakingMessageId === message.id
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    await navigator.clipboard.writeText(message.content)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleSpeak = () => {
    const cleanText = stripMarkdownForSpeech(message.content)
    onSpeak(cleanText, message.id || "")
  }

  const handleStopSpeak = () => {
    onStopSpeak()
  }

  return (
    <div className={cn("flex gap-3 animate-in", isUser ? "flex-row-reverse" : "")}>
      <div className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium bg-muted">
        {isUser ? (
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
        ) : (
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
          </svg>
        )}
      </div>
      <div className={cn("flex-1 max-w-[80%] space-y-2", isUser ? "text-right" : "")}>
        <div className={cn(
          "relative px-4 py-3 rounded-2xl",
          isUser
            ? "bg-primary text-primary-foreground rounded-tr-none"
            : "bg-secondary text-secondary-foreground rounded-tl-none"
        )}>
          {isStreaming ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              <span>Thinking...</span>
            </div>
          ) : (
            <p className="whitespace-pre-wrap break-words">{message.content || ""}</p>
          )}
          
          <div className="absolute bottom-1 right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={handleCopy}
              className="p-1.5 rounded hover:bg-white/10 transition-colors"
              aria-label={copied ? "Copied!" : "Copy"}
            >
              {copied ? (
                <svg className="h-4 w-4 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-4a2 2 0 00-2-2h-8a2 2 0 00-2 2v4a2 2 0 002 2z" />
                </svg>
              )}
            </button>
            
            {!isUser && !isStreaming && (
              <button
                className="p-1.5 rounded hover:bg-white/10 transition-colors"
                onClick={handleSpeak}
                disabled={!message.content}
                aria-label={thisIsSpeaking ? "Stop speaking" : "Speak response"}
              >
                {thisIsSpeaking ? (
                  <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9" />
                  </svg>
                ) : (
                  <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5.586l2 2z" />
                  </svg>
                )}
              </button>
            )}
          </div>
        </div>
        <p className="text-xs text-muted-foreground mt-1">{formatRelativeTime(message.timestamp)}</p>
      </div>
    </div>
  )
}