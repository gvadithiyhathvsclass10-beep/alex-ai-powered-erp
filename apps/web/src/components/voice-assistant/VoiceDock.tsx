"use client"

import { useRef, useEffect } from "react"
import { cn } from "@/lib/utils"
import { Mic, Square, Send, VolumeX } from "lucide-react"

interface VoiceDockProps {
  inputText: string
  setInputText: (text: string) => void
  onSend: () => void
  onKeyDown: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void
  onVoiceInput: () => void
  isProcessing: boolean
  isListening: boolean
  isSpeaking: boolean
  isVoiceSupported: boolean
  transcript: string
  interimTranscript: string
  onStop: () => void
}

/**
 * ONE input for both voice and text.
 * - Typing works as normal.
 * - While listening, your live speech appears in this same box; when you pause (or tap the
 *   square) it is sent automatically.
 */
export function VoiceDock({
  inputText,
  setInputText,
  onSend,
  onKeyDown,
  onVoiceInput,
  isProcessing,
  isListening,
  isSpeaking,
  isVoiceSupported,
  transcript,
  interimTranscript,
  onStop,
}: VoiceDockProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const liveSpeech = [transcript, interimTranscript].filter(Boolean).join(" ")
  const value = isListening ? liveSpeech : inputText

  // Auto-resize the textarea to its content
  useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = "auto"
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`
  }, [value])

  const status = isListening
    ? "Listening… pause or tap ■ to send"
    : isProcessing
      ? "Thinking…"
      : isSpeaking
        ? "Speaking… tap the mic to interrupt"
        : null

  return (
    <div className="flex flex-col gap-2 p-4 border-t border-border/50 bg-background/50 pb-[calc(env(safe-area-inset-bottom)+1rem)]">
      {isSpeaking && (
        <div className="flex justify-center">
          <button
            onClick={onStop}
            className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-red-600 bg-red-50 rounded-full hover:bg-red-100 transition-colors"
            aria-label="Stop speaking"
          >
            <VolumeX className="h-4 w-4" />
            <span>Stop speaking</span>
          </button>
        </div>
      )}

      <div
        className={cn(
          "flex items-end gap-2 rounded-2xl border bg-background px-2 py-2 transition-shadow",
          isListening ? "border-red-500/60 shadow-[0_0_0_3px_rgba(239,68,68,0.15)]" : "border-border focus-within:ring-2 focus-within:ring-primary"
        )}
      >
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={onKeyDown}
          readOnly={isListening}
          disabled={isProcessing}
          rows={1}
          placeholder={isListening ? "Listening… speak now" : "Type a message, or tap the mic to talk…"}
          className="flex-1 resize-none bg-transparent px-3 py-2.5 text-sm leading-5 outline-none placeholder:text-muted-foreground max-h-[160px] min-h-[2.5rem]"
          aria-label="Message"
        />

        <button
          onClick={onVoiceInput}
          disabled={!isVoiceSupported || isProcessing}
          className={cn(
            "h-10 w-10 shrink-0 rounded-full flex items-center justify-center transition-all",
            isListening
              ? "bg-red-500 animate-pulse text-white"
              : "bg-gradient-to-br from-cyan-500 to-blue-600 text-white hover:shadow-lg",
            (!isVoiceSupported || isProcessing) && "opacity-50 cursor-not-allowed"
          )}
          aria-label={isListening ? "Stop listening and send" : "Start voice input"}
          aria-pressed={isListening}
          title={!isVoiceSupported ? "Voice is not supported in this browser (use Chrome or Edge)" : isListening ? "Stop and send" : "Talk"}
        >
          {isListening ? <Square className="h-4 w-4" /> : <Mic className="h-5 w-5" />}
        </button>

        <button
          onClick={onSend}
          disabled={isListening || !inputText.trim() || isProcessing}
          className="h-10 w-10 shrink-0 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 text-white flex items-center justify-center transition-transform hover:scale-105 disabled:opacity-40 disabled:hover:scale-100 disabled:cursor-not-allowed"
          aria-label="Send message"
          title="Send"
        >
          <Send className="h-4 w-4" />
        </button>
      </div>

      {status && <p className="px-2 text-xs text-muted-foreground">{status}</p>}
    </div>
  )
}
