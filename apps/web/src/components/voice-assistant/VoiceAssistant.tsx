"use client"

import { useEffect, useRef, useState, useCallback } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { cn } from "@/lib/utils"
import { formatRelativeTime } from "@/lib/utils"
import { toast } from "@/hooks/use-toast"
import { Brain, Sparkles, MessageSquare, Settings, History, X, ChevronDown, Plus } from "lucide-react"
import { useVoiceConversation } from "@/hooks/use-voice-conversation"
import { VoiceOrb } from "./VoiceOrb"
import { MessageBubble } from "./MessageBubble"
import { VoiceDock } from "./VoiceDock"
import { VoiceSettings } from "./VoiceSettings"
import { HistorySheet } from "./HistorySheet"
import { ErrorBanner } from "./ErrorBanner"
import { EmptyState } from "@/components/ui/empty-state"
import { TranscriptList } from "./TranscriptList"
import { ScrollArea } from "@/components/ui/scroll-area"
import type { Message, Conversation } from "./types"

export function VoiceAssistant({ onNavigate }: { onNavigate?: (href: string) => void }) {
  const {
    // Data
    conversationId,
    messages,
    conversations,
    voices,
    isVoiceSupported,
    
    // State
    voiceState,
    selectedVoice,
    setSelectedVoice,
    inputMode,
    setInputMode,
    showSettings,
    setShowSettings,
    showHistory,
    setShowHistory,
    speakReplies,
    setSpeakReplies,
    handsFree,
    setHandsFree,
    recognitionLanguage,
    setRecognitionLanguage,
    speechRate,
    setSpeechRate,
    speechPitch,
    setSpeechPitch,
    voiceVolume,
    setVoiceVolume,
    error,
    setError,
    isProcessing,
    streamingMessage,
    speakingMessageId,
    isProcessingRef,
    
    // Speech recognition
    transcript,
    interimTranscript,
    isListening,
    isSupported: isSpeechRecognitionSupported,
    recognitionError,
    audioLevel,
    startListening,
    stopListening,
    resetTranscript,
    clearError,
    
    // Speech synthesis
    speak,
    cancel,
    isSpeaking: isSpeakingSynced,
    isSpeechSynthesisSupported,
    
    // Actions
    handleSendText,
    handleVoiceInput,
    handleStop,
    handleSpeakResponse,
    handleStopSpeaking,
    handleSelectConversation,
    handleDeleteConversation,
    handleNewConversation,
    setConversationId,
    setVoices,
  } = useVoiceConversation()

  const [inputText, setInputText] = useState("")
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const abortControllerRef = useRef<AbortController | null>(null)

  // Load voices on mount
  useEffect(() => {
    const loadVoices = () => {
      const availableVoices = window.speechSynthesis.getVoices()
      if (availableVoices.length > 0) {
        setVoices(availableVoices)
        const preferredVoice = availableVoices.find(v => 
          v.lang.startsWith("en") && 
          (v.name.includes("Natural") || v.name.includes("Neural") || v.name.includes("Google") || v.name.includes("Microsoft"))
        ) || availableVoices.find(v => v.lang.startsWith("en"))
        if (preferredVoice && !selectedVoice) setSelectedVoice(preferredVoice)
      }
    }
    loadVoices()
    window.speechSynthesis.onvoiceschanged = loadVoices
    return () => { window.speechSynthesis.onvoiceschanged = null }
  }, [selectedVoice])

  // Scroll to bottom when new messages arrive
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [messages.length, streamingMessage, isProcessing])

  const isListeningSynced = isListening
  const isVoiceSupportedComputed = isSpeechRecognitionSupported && isSpeechSynthesisSupported

  return (
    <div className="flex h-full min-h-0 bg-background overflow-hidden">
      {/* Error Banner */}
      <ErrorBanner
        error={error}
        onDismiss={() => setError(null)}
        onRetry={handleVoiceInput}
        onOpenSettings={() => setShowSettings(true)}
      />

      {/* Voice Orb - Central Control */}
      <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-40 sm:bottom-32">
        <VoiceOrb
          state={voiceState}
          audioLevel={audioLevel}
          onClick={handleVoiceInput}
          onStop={handleStop}
          disabled={isProcessing && voiceState !== "speaking"}
          error={error}
          isSpeaking={voiceState === "speaking"}
        />
      </div>

      {/* Settings Panel */}
      <VoiceSettings
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
        selectedVoice={selectedVoice}
        setSelectedVoice={setSelectedVoice}
        voices={voices}
        speakReplies={speakReplies}
        setSpeakReplies={setSpeakReplies}
        handsFree={handsFree}
        setHandsFree={setHandsFree}
        recognitionLanguage={recognitionLanguage}
        setRecognitionLanguage={setRecognitionLanguage}
        speechRate={speechRate}
        setSpeechRate={setSpeechRate}
        speechPitch={speechPitch}
        setSpeechPitch={setSpeechPitch}
        voiceVolume={voiceVolume}
        setVoiceVolume={setVoiceVolume}
      />

      {/* History Sheet */}
      <HistorySheet
        isOpen={showHistory}
        onClose={() => setShowHistory(false)}
        conversations={conversations}
        currentConversationId={conversationId}
        onSelectConversation={(id) => { setConversationId(id); setShowHistory(false); }}
        onDeleteConversation={(id, e) => { e.stopPropagation(); /* delete logic */ }}
      />

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-h-0">
        {/* Header */}
        <header className="flex h-14 items-center justify-between border-b border-border/50 px-4 sm:px-6 bg-background/80 backdrop-blur sticky top-0 z-10">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Brain className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h1 className="font-semibold text-foreground">Voice Assistant</h1>
                <p className="text-xs text-muted-foreground">Your personal AI academic mentor</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {/* Voice Support Indicator */}
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-green-500/20 text-green-600">
                <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h10m-7 4l3 3m0 0l3-3m-3 3V3" />
                </svg>
                <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h10m-7 4l3 3m0 0l3-3m-3 3V3" />
                </svg>
                <span>Voice Ready</span>
              </div>

              {/* Settings */}
              <button
                onClick={() => setShowSettings(!showSettings)}
                className="p-2 rounded-xl bg-muted hover:bg-muted/50 transition-colors"
                aria-label={showSettings ? "Close settings" : "Open settings"}
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.065 2.573c-.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.065-2.573c.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </button>

              {/* New Conversation */}
              <button
                onClick={() => handleNewConversation()}
                className="hidden sm:flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-primary bg-primary/10 rounded-lg hover:bg-primary/20 transition-colors"
                disabled={isProcessing}
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                New Chat
              </button>
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-h-0">
          <div className="flex-1 overflow-y-auto p-4 space-y-4" ref={messagesEndRef}>
            {messages.length === 0 && !isProcessing && !streamingMessage ? (
              <div className="flex flex-col items-center justify-center h-full min-h-[300px] p-8 text-center">
                <div className="p-4 rounded-full bg-primary/10 mb-4">
                  <Brain className="h-10 w-10 text-primary" />
                </div>
                <h3 className="font-semibold text-lg mb-2">Welcome to your AI Academic Mentor</h3>
                <p className="text-sm text-muted-foreground mb-6 max-w-sm">
                  Tap the mic and start talking. I can help with explanations, study planning, exam prep, and more.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {["Explain a topic", "Plan my study week", "Quiz me", "Help me prepare for an exam"].map((suggestion) => (
                    <button
                      key={suggestion}
                      onClick={() => handleSendText(suggestion)}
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
                      onCopy={(text) => navigator.clipboard.writeText(text)}
                      onSpeak={handleSpeakResponse}
                      onStopSpeak={handleStopSpeaking}
                    />
                  ))}
                  
                  {/* Streaming message */}
                  {streamingMessage && (
                    <MessageBubble
                      message={{ 
                        role: "assistant", 
                        content: streamingMessage, 
                        timestamp: new Date().toISOString(),
                        id: "streaming"
                      }}
                      isStreaming={true}
                      isSpeaking={false}
                      speakingMessageId={null}
                      onCopy={() => {}}
                      onSpeak={() => {}}
                      onStopSpeak={() => {}}
                    />
                  )}

                  {/* Assistant speaking indicator */}
                  {isSpeakingSynced && !streamingMessage && (
                    <div className="flex justify-start">
                      <div className="flex items-center gap-2 px-4 py-2 bg-secondary rounded-2xl rounded-tl-none max-w-[80%]">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                          </svg>
                          <span>Speaking...</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {isProcessing && (
                    <div className="flex justify-start">
                      <div className="flex items-center gap-2 px-4 py-2 bg-secondary rounded-2xl rounded-tr-none max-w-[80%]">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                          </svg>
                          <span>Thinking...</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}

            {/* Error Banner */}
            {error && (
              <div className="mx-4 mb-4 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm animate-in slide-in-from-top-2">
                <div className="flex items-center gap-2">
                  <svg className="h-4 w-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                  <span className="text-sm">{error}</span>
                  <button
                    onClick={() => setError(null)}
                    className="ml-auto px-2 py-1 text-xs text-destructive hover:text-destructive/80"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            )}

            {/* Input Area */}
            <div className="p-4 border-t border-border/50 bg-background/50 pb-[calc(env(safe-area-inset-bottom)+1rem)]">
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

                {/* Main input area */}
                <div className="flex items-end gap-2">
                  {/* Voice mode - big mic button */}
                  {inputMode === "voice" ? (
                    <button
                      onClick={handleVoiceInput}
                      disabled={!isVoiceSupportedComputed || isProcessing}
                      className={cn(
                        "relative h-14 w-14 rounded-full transition-all duration-200 flex items-center justify-center",
                        isListening
                          ? "bg-red-500 animate-pulse shadow-[0_0_20px_rgb(239,68,68)] border-red-500/30"
                          : "bg-gradient-to-br from-cyan-500 to-blue-600 hover:shadow-lg",
                        !isVoiceSupportedComputed && "opacity-50 cursor-not-allowed"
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
                  ) : (
                    <div className="flex-1 flex items-end gap-2">
                      <div className="flex-1 flex items-center gap-2">
                        <textarea
                          ref={inputRef}
                          value={inputText}
                          onChange={(e) => setInputText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && !e.shiftKey) {
                              e.preventDefault()
                              const text = inputText.trim()
                              if (text) {
                                handleSendText(text)
                                setInputText("")
                              }
                            }
                          }}
                          placeholder="Type your message..."
                          className="flex-1 px-4 py-3 bg-background border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary min-h-[2.5rem] max-h-[160px] resize-none"
                          disabled={isProcessing}
                          style={{ height: "auto" }}
                        />
                        <button
                          onClick={() => {
                            const text = inputText.trim()
                            if (text) {
                              handleSendText(text)
                              setInputText("")
                            }
                          }}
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
                    <button
                      onClick={() => setInputMode("voice")}
                      disabled={!isVoiceSupportedComputed}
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
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}