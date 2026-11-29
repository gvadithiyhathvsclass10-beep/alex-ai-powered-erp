"use client"

import { useRef, useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import { Mic, MicOff, Send, Volume2, VolumeX, Settings, X, ChevronDown, Zap, Sparkles, MessageSquare, Brain } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { ScrollArea } from "@/components/ui/scroll-area"
import { formatRelativeTime } from "@/lib/utils"

interface VoiceDockProps {
  inputMode: "voice" | "text"
  setInputMode: (mode: "voice" | "text") => void
  inputText: string
  setInputText: (text: string) => void
  inputRef: React.RefObject<HTMLTextAreaElement>
  onSend: () => void
  onVoiceInput: () => void
  isProcessing: boolean
  isListening: boolean
  isSpeaking: boolean
  isSpeechRecognitionSupported: boolean
  selectedVoice: SpeechSynthesisVoice | null
  setSelectedVoice: (voice: SpeechSynthesisVoice | null) => void
  voices: SpeechSynthesisVoice[]
  speakReplies: boolean
  setSpeakReplies: (enabled: boolean) => void
  handsFree: boolean
  setHandsFree: (enabled: boolean) => void
  onStop: () => void
  transcript: string
  interimTranscript: string
  showSettings: boolean
  setShowSettings: (show: boolean) => void
}

export function VoiceDock({
  inputMode,
  setInputMode,
  inputText,
  setInputText,
  inputRef,
  onSend,
  onVoiceInput,
  isProcessing,
  isListening,
  isSpeaking,
  isSpeechRecognitionSupported,
  selectedVoice,
  setSelectedVoice,
  voices,
  speakReplies,
  setSpeakReplies,
  handsFree,
  setHandsFree,
  onStop,
  transcript,
  interimTranscript,
  showSettings,
  setShowSettings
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

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      onSend()
    }
  }

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    // Handle paste, could add special handling if needed
  }

  return (
    <div className="flex flex-col gap-3 p-4 border-t border-border/50 bg-background/50 pb-[calc(env(safe-area-inset-bottom)+1rem)]">
      {/* Live transcript display when listening */}
      {(transcript || interimTranscript) && inputMode === "voice" && (
        <div className="flex items-center gap-2 p-3 bg-secondary/50 rounded-xl border border-border/30 animate-in slide-in-from-bottom-2 duration-200">
          <span className="flex-1 px-3 py-2 bg-background/50 rounded-lg text-sm text-foreground min-h-[2.5rem]">
            {interimTranscript || transcript}
          </span>
          {interimTranscript && (
            <span className="text-xs text-muted-foreground font-mono animate-pulse">●</span>
          )}
        </div>
      )}

      {/* Settings Panel */}
      {showSettings && (
        <div className="fixed inset-0 z-50 flex items-end justify-end">
          <div className="absolute inset-0 bg-black/50" onClick={() => setShowSettings(false)} />
          <div className="relative w-full max-w-sm bg-background border-l border-border h-full p-4 overflow-y-auto animate-in slide-in-from-right">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold">Voice Settings</h3>
              <button onClick={() => setShowSettings(false)} className="p-1 rounded hover:bg-muted" aria-label="Close settings">
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">Voice Selection</label>
                <select
                  value={selectedVoice?.name || ""}
                  onChange={(e) => {
                    const voice = voices.find(v => v.name === e.target.value)
                    if (voice) setSelectedVoice(voice)
                  }}
                  className="mt-2 w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="">Select voice (auto)</option>
                  {voices.map((voice) => (
                    <option key={voice.name} value={voice.name}>
                      {voice.name} <span className="text-xs text-muted-foreground">({voice.lang})</span>{voice.default && " ✓"}
                    </option>
                  ))}
                  {voices.length === 0 && <option value="" disabled>No voices available</option>}
                </select>
              </div>

              <div>
                <label className="text-sm font-medium">Recognition Language</label>
                <select
                  value="en-US"
                  onChange={(e) => console.log("Language changed:", e.target.value)}
                  className="mt-2 w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="en-US">English (US)</option>
                  <option value="en-GB">English (UK)</option>
                  <option value="es-ES">Spanish</option>
                  <option value="fr-FR">French</option>
                  <option value="de-DE">German</option>
                  <option value="it-IT">Italian</option>
                  <option value="ja-JP">Japanese</option>
                  <option value="ko-KR">Korean</option>
                  <option value="zh-CN">Chinese (Simplified)</option>
                </select>
              </div>

              <div>
                <label className="text-sm font-medium">Speech Rate</label>
                <input
                  type="range"
                  min="0.5"
                  max="2"
                  step="0.1"
                  value={1}
                  onChange={(e) => console.log("Rate:", e.target.value)}
                  className="mt-2 w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer"
                />
              </div>

              <div className="space-y-2 pt-2 border-t">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={speakReplies}
                    onChange={(e) => setSpeakReplies(e.target.checked)}
                    className="h-4 w-4 rounded border-border text-primary focus:ring-2 focus:ring-primary"
                  />
                  <span className="text-sm">Speak replies automatically</span>
                </label>

                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={handsFree}
                    onChange={(e) => setHandsFree(e.target.checked)}
                    className="h-4 w-4 rounded border-border text-primary focus:ring-2 focus:ring-primary"
                  />
                  <span className="text-sm">Hands-free mode (auto-listen after reply)</span>
                </label>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main input area */}
      <div className="flex items-end gap-2">
        {/* Main input area - voice or text */}
        <div className="flex-1 flex items-center gap-2">
          {inputMode === "voice" ? (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    onClick={onVoiceInput}
                    disabled={!isSpeechRecognitionSupported || isProcessing}
                    className={cn(
                      "relative h-14 w-14 rounded-full transition-all duration-200 flex items-center justify-center",
                      isListening
                        ? "bg-red-500 animate-pulse shadow-[0_0_20px_rgb(239,68,68)] border-red-500/30"
                        : "bg-gradient-to-br from-cyan-500 to-blue-600 hover:shadow-lg",
                      !isSpeechRecognitionSupported && "opacity-50 cursor-not-allowed"
                    )}
                    aria-label={isListening ? "Stop listening" : "Start voice input"}
                    aria-pressed={isListening}
                  >
                    {isListening ? (
                      <svg className="h-7 w-7 text-red-100" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h10m-7 4l3 3m0 0l3-3m-3 3V3" />
                      </svg>
                    ) : (
                      <svg className="h-7 w-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h10m-7 4l3 3m0 0l3-3m-3 3V3" />
                      </svg>
                    )}
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top" align="center">
                  <div className="space-y-1">
                    <p>{isListening ? "Stop listening" : "Start voice input"}</p>
                    {!isSpeechRecognitionSupported && <span className="text-xs">(Not supported in this browser)</span>}
                    {isListening && <span className="text-xs text-green-600">Speak now...</span>}
                  </div>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          ) : (
            <div className="flex-1 flex items-end gap-2">
              <div className="flex-1 flex items-center gap-2">
                <textarea
                  ref={textareaRef}
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault()
                      onSend()
                    }
                  }}
                  onPaste={(e) => {
                    // Handle paste if needed
                  }}
                  placeholder="Type your message..."
                  className="flex-1 px-4 py-3 bg-background border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary min-h-[2.5rem] max-h-[160px] resize-none"
                  disabled={isProcessing}
                  style={{ height: `${textAreaHeight}px` }}
                />
                <button
                  onClick={onSend}
                  disabled={!inputText.trim() || isProcessing}
                  className="h-12 w-12 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center transition-transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
                  aria-label="Send message"
                >
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                  </svg>
                </button>
              </div>
            </div>
          )}

          {/* Mode toggle & Settings */}
          <div className="flex items-center gap-1">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    onClick={() => setInputMode("voice")}
                    disabled={!isSpeechRecognitionSupported}
                    className={cn(
                      "p-2 rounded-xl transition-colors",
                      inputMode === "voice" ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-muted/50"
                    )}
                    aria-label="Voice input"
                    aria-pressed={inputMode === "voice"}
                  >
                    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h10m-7 4l3 3m0 0l3-3m-3 3V3" />
                    </svg>
                  </button>
                </TooltipTrigger>
                <TooltipContent side="bottom">Voice input {!isSpeechRecognitionSupported && "(Unavailable)"}</TooltipContent>
              </Tooltip>
            </TooltipProvider>

            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    onClick={() => setInputMode("text")}
                    className={cn(
                      "p-2 rounded-xl transition-colors",
                      inputMode === "text" ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-muted/50"
                    )}
                    aria-label="Text input"
                    aria-pressed={inputMode === "text"}
                  >
                    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                    </svg>
                  </button>
                </TooltipTrigger>
                <TooltipContent side="bottom">Text input</TooltipContent>
              </Tooltip>
            </TooltipProvider>

            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    onClick={() => setShowSettings(!showSettings)}
                    className="p-2 rounded-xl bg-muted hover:bg-muted/50 transition-colors"
                    aria-label={showSettings ? "Close settings" : "Open settings"}
                  >
                    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.065 2.573c-.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.065-2.573c.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  </button>
                </TooltipTrigger>
                <TooltipContent side="bottom">Settings</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        </div>
      </div>
    </div>
  )
}