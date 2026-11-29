"use client"

import { useRef, useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import { Mic, Square, Send, Volume2, VolumeX } from "lucide-react"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"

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
  const [textAreaHeight, setTextAreaHeight] = useState(44)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto"
      const height = Math.min(textareaRef.current.scrollHeight, 160)
      setTextAreaHeight(height)
      textareaRef.current.style.height = `${height}px`
    }
  }, [inputText])

  const handleStopClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    e.preventDefault()
    onStop()
  }

  return (
    <TooltipProvider>
      <div className="flex flex-col gap-2 p-4 border-t border-border/50 bg-background/50 pb-[calc(env(safe-area-inset-bottom)+1rem)]">
        {/* Live transcript display when listening */}
        {(transcript || interimTranscript) && (
          <div className="flex items-center gap-2 p-3 bg-secondary/50 rounded-xl border border-border/30 animate-in slide-in-from-bottom-2 duration-200">
            <span className="flex-1 px-3 py-2 bg-background/50 rounded-lg text-sm text-foreground min-h-[2.5rem]">
              {interimTranscript || transcript}
            </span>
            {interimTranscript && (
              <span className="text-xs text-muted-foreground font-mono animate-pulse">●</span>
            )}
          </div>
        )}

        {/* Stop speaking pill */}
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

        {/* Main input area */}
        <div className="flex items-end gap-2">
          {/* Mic button */}
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                onClick={onVoiceInput}
                disabled={!isVoiceSupported || isProcessing}
                className={cn(
                  "relative h-12 w-12 rounded-full transition-all duration-200 flex items-center justify-center",
                  isListening
                    ? "bg-red-500 animate-pulse shadow-[0_0_20px_rgb(239,68,68)] border-red-500/30"
                    : "bg-gradient-to-br from-cyan-500 to-blue-600 hover:shadow-lg",
                  !isVoiceSupported && "opacity-50 cursor-not-allowed"
                )}
                aria-label={isListening ? "Stop listening" : "Start voice input"}
                aria-pressed={isListening}
              >
                {isListening ? (
                  <Square className="h-6 w-6 text-red-100" />
                ) : (
                  <Mic className="h-6 w-6 text-white" />
                )}
              </button>
            </TooltipTrigger>
            <TooltipContent side="top" align="center">
              <div className="space-y-1">
                <p>{isListening ? "Stop listening" : "Start voice input"}</p>
                {!isVoiceSupported && <span className="text-xs">(Not supported in this browser)</span>}
                {isListening && <span className="text-xs text-green-600">Speak now...</span>}
              </div>
            </TooltipContent>
          </Tooltip>

          {/* Text input */}
          <div className="flex-1 flex items-center gap-2">
            <textarea
              ref={textareaRef}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder="Type your message..."
              className="flex-1 px-4 py-3 bg-background border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary min-h-[2.5rem] max-h-[160px] resize-none"
              disabled={isProcessing}
              style={{ height: `${textAreaHeight}px` }}
              rows={1}
            />
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  onClick={onSend}
                  disabled={!inputText.trim() || isProcessing}
                  className="h-10 w-10 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center transition-transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
                  aria-label="Send message"
                >
                  <Send className="h-5 w-5 text-white" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="bottom">Send</TooltipContent>
            </Tooltip>
          </div>
        </div>
      </div>
    </TooltipProvider>
  )
}