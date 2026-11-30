"use client"

import { useRef, useCallback, useEffect, useState } from "react"
import { useVoiceConversation } from "@/hooks/use-voice-conversation"
import { Toolbar } from "./Toolbar"
import { TranscriptList, type TranscriptListHandle } from "./TranscriptList"
import { VoiceDock } from "./VoiceDock"
import { VoiceSettings } from "./VoiceSettings"
import { HistorySheet } from "./HistorySheet"
import { ErrorBanner } from "./ErrorBanner"
import { VoiceOrb } from "./VoiceOrb"
import type { Conversation } from "./types"

export function VoiceAssistant() {
  const {
    // Data
    conversationId,
    messages,
    conversations,
    voices,
    isVoiceSupported,
    healthInfo,
    
    // State
    voiceState,
    selectedVoice,
    setSelectedVoice,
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
    silenceMs,
    setSilenceMs,
    maxEmptyRounds,
    setMaxEmptyRounds,
    error,
    errorCode,
    errorProvider,
    errorModel,
    setError,
    isProcessing,
    isSpeaking,
    speakingMessageId,
    
    // Speech recognition
    transcript,
    interimTranscript,
    isListening,
    isSupported: isSpeechRecognitionSupported,
    audioLevel,
    startListening,
    stopListening,
    resetTranscript,
    clearError,
    
    // Speech synthesis
    speak,
    cancel,
    
    // Actions
    handleSendText,
    handleVoiceInput,
    handleStop,
    handleSpeakResponse,
    handleStopSpeaking,
    handleSelectConversation,
    handleDeleteConversation,
    handleNewConversation,
    handleRetry,
    setConversationId,
  } = useVoiceConversation()

  const [showSettings, setShowSettings] = useState(false)
  const [showHistory, setShowHistory] = useState(false)
  const [inputText, setInputText] = useState("")
  const transcriptListRef = useRef<TranscriptListHandle>(null)
  const [userScrolled, setUserScrolled] = useState(false)
  const [healthError, setHealthError] = useState<string | null>(null)

  // Check health on mount
  useEffect(() => {
    let mounted = true
    const checkHealth = async () => {
      try {
        const res = await fetch("/api/voice-assistant/health")
        const data = await res.json()
        if (mounted && !data.ok) {
          setHealthError(data.hint || data.error || "Voice assistant not configured")
        }
      } catch {}
    }
    checkHealth()
    return () => { mounted = false }
  }, [])

  // Scroll to bottom when new messages arrive
  const scrollToBottom = useCallback(() => {
    if (!userScrolled) {
      transcriptListRef.current?.scrollToBottom()
    }
  }, [userScrolled])

  useEffect(() => {
    scrollToBottom()
  }, [messages.length, isProcessing, scrollToBottom])

  // Handle scroll to detect user scrolling
  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget
    const isAtBottom = scrollHeight - scrollTop - clientHeight < 50
    setUserScrolled(!isAtBottom)
  }, [])

  const handleSend = useCallback(() => {
    const text = inputText.trim()
    if (text) {
      handleSendText(text)
      setInputText("")
    }
  }, [inputText, handleSendText])

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }, [handleSend])

  return (
    <div className="flex flex-col h-full min-h-0 bg-background">
      {/* Error Banner */}
      {(error || healthError) && (
        <ErrorBanner
          error={error || healthError}
          errorCode={errorCode}
          errorProvider={errorProvider}
          errorModel={errorModel}
          healthInfo={healthInfo}
          onDismiss={clearError}
          onRetry={handleRetry}
          onOpenSettings={() => setShowSettings(true)}
          onOpenAISettings={() => window.open('/dashboard/ai-settings', '_blank')}
        />
      )}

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
        silenceMs={silenceMs}
        setSilenceMs={setSilenceMs}
        maxEmptyRounds={maxEmptyRounds}
        setMaxEmptyRounds={setMaxEmptyRounds}
      />

      {/* History Sheet */}
      <HistorySheet
        isOpen={showHistory}
        onClose={() => setShowHistory(false)}
        conversations={conversations}
        currentConversationId={conversationId}
        onSelectConversation={handleSelectConversation}
        onDeleteConversation={handleDeleteConversation}
      />

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-h-0">
        {/* Toolbar */}
        <Toolbar
          isProcessing={isProcessing}
          isListening={isListening}
          isSpeaking={isSpeaking}
          voiceState={voiceState}
          onNewChat={handleNewConversation}
          onHistoryClick={() => setShowHistory(true)}
          onSettingsClick={() => setShowSettings(true)}
          speakReplies={speakReplies}
          onSpeakRepliesToggle={setSpeakReplies}
        />

        {/* Transcript */}
        <TranscriptList
          ref={transcriptListRef}
          messages={messages}
          onSuggestion={(text) => { void handleSendText(text) }}
          userScrolled={userScrolled}
          setUserScrolled={setUserScrolled}
          isProcessing={isProcessing}
          isSpeaking={isSpeaking}
          speakingMessageId={speakingMessageId}
          onCopy={(text) => navigator.clipboard.writeText(text)}
          onSpeak={handleSpeakResponse}
          onStopSpeak={handleStopSpeaking}
        />

        {/* Voice Orb (only when empty) */}
        {/* The orb is now integrated into the empty state in TranscriptList */}

        {/* Voice Dock */}
        <VoiceDock
          inputText={inputText}
          setInputText={setInputText}
          onSend={handleSend}
          onKeyDown={handleKeyDown}
          onVoiceInput={handleVoiceInput}
          isProcessing={isProcessing}
          isListening={isListening}
          isSpeaking={isSpeaking}
          isVoiceSupported={isVoiceSupported}
          transcript={transcript}
          interimTranscript={interimTranscript}
          onStop={handleStop}
        />
      </div>
    </div>
  )
}