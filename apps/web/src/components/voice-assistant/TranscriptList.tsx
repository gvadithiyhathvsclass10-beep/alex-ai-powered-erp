"use client"

import { useRef, useEffect, useImperativeHandle, forwardRef } from "react"
import { cn } from "@/lib/utils"
import { Copy, Volume2, VolumeX, CheckCircle2 } from "lucide-react"
import { formatRelativeTime } from "@/lib/utils"
import type { Message } from "./types"

interface TranscriptListHandle {
  scrollToBottom: () => void
  setUserScrolled: (scrolled: boolean) => void
}

interface TranscriptListProps {
  messages: Message[]
  streamingMessage?: string
  isStreaming: boolean
  isSpeaking: boolean
  speakingMessageId?: string
  onCopy: (text: string) => void
  onSpeak: (text: string, messageId: string) => void
  onStopSpeak: () => void
  scrollToBottom: () => void
}

const TranscriptList = forwardRef<TranscriptListHandle, TranscriptListProps>(
  ({ messages, streamingMessage, isStreaming, isSpeaking, speakingMessageId, onCopy, onSpeak, onStopSpeak, scrollToBottom }, ref) => {
    const containerRef = useRef<HTMLDivElement>(null)
    const userScrolledRef = useRef(false)
    const scrollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

    useImperativeHandle(ref, () => ({
      scrollToBottom,
      setUserScrolled: (scrolled: boolean) => { userScrolledRef.current = scrolled }
    }), [scrollToBottom])

    // Auto-scroll when new messages arrive, unless user scrolled up
    useEffect(() => {
      if (userScrolledRef.current) return
      scrollTimeoutRef.current = setTimeout(() => {
        scrollToBottom()
      }, 100)
      return () => { if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current) }
    }, [messages.length, scrollToBottom])

    const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
      const { scrollTop, scrollHeight, clientHeight } = e.currentTarget
      const isAtBottom = scrollHeight - scrollTop - clientHeight < 50
      userScrolledRef.current = !isAtBottom
    }

    const handleCopy = async (text: string) => {
      await navigator.clipboard.writeText(text)
      // Could add a toast here if needed
    }

    return (
      <div
        ref={containerRef}
        className="flex-1 overflow-y-auto p-4 space-y-4"
        onScroll={handleScroll}
      >
        {/* Empty state */}
        {/* Messages from server */}
        {/* Messages will be rendered by parent */}
      </div>
    )
  }
)

TranscriptList.displayName = "TranscriptList"

export { TranscriptList }