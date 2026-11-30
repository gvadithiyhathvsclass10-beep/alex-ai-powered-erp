"use client"

import { useRef, useImperativeHandle, forwardRef, useEffect } from "react"
import { cn } from "@/lib/utils"
import { MessageBubble } from "./MessageBubble"
import { VoiceOrb } from "./VoiceOrb"
import type { Message } from "./types"

export interface TranscriptListHandle {
  scrollToBottom: () => void
  setUserScrolled: (scrolled: boolean) => void
}

interface TranscriptListProps {
  messages?: Message[]
  onSuggestion?: (text: string) => void
  isProcessing: boolean
  isSpeaking: boolean
  speakingMessageId: string | null
  onCopy: (text: string) => void
  onSpeak: (text: string) => void
  onStopSpeak: () => void
  userScrolled: boolean
  setUserScrolled: (scrolled: boolean) => void
}

const TranscriptListInner = forwardRef<TranscriptListHandle, TranscriptListProps>(
  ({ 
    messages = [], 
    onSuggestion,
    isProcessing, 
    isSpeaking, 
    speakingMessageId, 
    onCopy, 
    onSpeak, 
    onStopSpeak,
    userScrolled,
    setUserScrolled,
  }, ref) => {
    const bottomRef = useRef<HTMLDivElement>(null)
    const scrollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

    const scrollToBottom = () => {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" })
    }

    useImperativeHandle(ref, () => ({
      scrollToBottom,
      setUserScrolled: (scrolled: boolean) => { setUserScrolled(scrolled) }
    }), [setUserScrolled])

    // Auto-scroll when new messages arrive, unless user scrolled up
    useEffect(() => {
      if (userScrolled) return
      scrollTimeoutRef.current = setTimeout(() => {
        scrollToBottom()
      }, 100)
      return () => { if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current) }
    }, [messages.length, isProcessing, isSpeaking, userScrolled])

    const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
      const { scrollTop, scrollHeight, clientHeight } = e.currentTarget
      const isAtBottom = scrollHeight - scrollTop - clientHeight < 50
      setUserScrolled(!isAtBottom)
    }

    const hasMessages = messages.length > 0

    return (
      <div
        className="flex-1 overflow-y-auto p-4 space-y-4"
        onScroll={handleScroll}
      >
        {!hasMessages && !isProcessing ? (
          <div className="flex flex-col items-center justify-center h-full min-h-[300px] p-8 text-center">
            <VoiceOrb 
              state="idle" 
              audioLevel={0}
              onClick={() => {}}
            />
            <h3 className="font-semibold text-lg mt-4 mb-2">Welcome to your AI Academic Mentor</h3>
            <p className="text-sm text-muted-foreground mb-6 max-w-sm">
              Tap the mic and start talking. I can help with explanations, study planning, exam prep, and more.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {["Explain a topic", "Plan my study week", "Quiz me", "Help me prepare for an exam"].map((suggestion) => (
                <button
                  key={suggestion}
                  onClick={() => onSuggestion?.(suggestion)}
                  disabled={isProcessing}
                  className="w-full sm:w-auto px-4 py-2 text-sm font-medium text-primary bg-primary/10 rounded-lg hover:bg-primary/20 transition-colors"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            <div className="space-y-4">
              {messages.map((msg, index) => (
                <MessageBubble
                  key={`${msg.role}-${msg.id || msg.timestamp}-${index}`}
                  message={msg}
                  isStreaming={false}
                  isSpeaking={speakingMessageId === (msg.id || msg.timestamp)}
                  speakingMessageId={speakingMessageId}
                  onCopy={onCopy}
                  onSpeak={onSpeak}
                  onStopSpeak={onStopSpeak}
                />
              ))}
              
              {/* Thinking indicator */}
              {isProcessing && !isSpeaking && (
                <div className="flex justify-start">
                  <div className="flex items-center gap-2 px-4 py-2 bg-muted rounded-2xl rounded-tr-none max-w-[80%]">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <span className="flex gap-1">
                        <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/50 animate-bounce" style={{ animationDelay: "0ms" }} />
                        <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/50 animate-bounce" style={{ animationDelay: "150ms" }} />
                        <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/50 animate-bounce" style={{ animationDelay: "300ms" }} />
                      </span>
                      <span>Thinking...</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Speaking indicator */}
              {isSpeaking && !isProcessing && (
                <div className="flex justify-start">
                  <div className="flex items-center gap-2 px-4 py-2 bg-primary/10 rounded-2xl rounded-tl-none max-w-[80%]">
                    <div className="flex items-center gap-2 text-sm text-primary">
                      <span className="flex gap-1">
                        <span className="h-1.5 w-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: "0ms" }} />
                        <span className="h-1.5 w-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: "150ms" }} />
                        <span className="h-1.5 w-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: "300ms" }} />
                      </span>
                      <span>Speaking...</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div ref={bottomRef} />
          </>
        )}
      </div>
    )
  }
)

TranscriptListInner.displayName = "TranscriptList"

export const TranscriptList = TranscriptListInner