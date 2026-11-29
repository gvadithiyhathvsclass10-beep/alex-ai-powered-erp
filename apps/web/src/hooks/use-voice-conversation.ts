"use client"

import { useState, useCallback, useEffect, useRef } from "react"
import { useSpeechToText } from "./use-speech-to-text"
import { useSpeechSynthesis } from "./use-speech-synthesis"
import type { Message, Conversation } from "@/components/voice-assistant/types"

interface VoiceSettings {
  speakReplies: boolean
  handsFree: boolean
  selectedVoice: string | null
  recognitionLanguage: string
  speechRate: number
  speechPitch: number
  voiceVolume: number
  silenceMs: number
  maxEmptyRounds: number
}

const SETTINGS_STORAGE_KEY = "alex-voice-settings"

function getDefaultSettings(): VoiceSettings {
  return {
    speakReplies: true,
    handsFree: false,
    selectedVoice: null,
    recognitionLanguage: "en-US",
    speechRate: 1,
    speechPitch: 1,
    voiceVolume: 1,
    silenceMs: 1500,
    maxEmptyRounds: 3,
  }
}

function loadSettings(): VoiceSettings {
  if (typeof window === "undefined") return getDefaultSettings()
  try {
    const stored = localStorage.getItem(SETTINGS_STORAGE_KEY)
    return stored ? { ...getDefaultSettings(), ...JSON.parse(stored) } : getDefaultSettings()
  } catch {
    return getDefaultSettings()
  }
}

function saveSettings(settings: VoiceSettings): void {
  if (typeof window === "undefined") return
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings))
  } catch {}
}

// Extended message type with failure/retry state
interface VoiceMessage extends Message {
  failed?: boolean
  retryable?: boolean
}

export function useVoiceConversation() {
  // Voice settings (persisted in localStorage)
  const [settings, setSettings] = useState<VoiceSettings>(() => loadSettings())
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])

  // Conversation state (server as source of truth)
  const [conversationId, setConversationId] = useState<string | null>(null)
  const [messages, setMessages] = useState<VoiceMessage[]>([])
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [isLoadingConversations, setIsLoadingConversations] = useState(true)
  const [isLoadingMessages, setIsLoadingMessages] = useState(false)

  // Processing state
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [errorCode, setErrorCode] = useState<string | null>(null)
  const [errorProvider, setErrorProvider] = useState<string | null>(null)
  const [errorModel, setErrorModel] = useState<string | null>(null)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null)
  const [healthInfo, setHealthInfo] = useState<{ provider?: string; model?: string; source?: string } | null>(null)

  // Refs
  const abortControllerRef = useRef<AbortController | null>(null)
  const isProcessingRef = useRef(false)
  const speakQueueRef = useRef<string[]>([])
  const isSpeakingQueueRef = useRef(false)
  const pendingUserMessageRef = useRef<string | null>(null)
  const retryTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Speech recognition
  const {
    transcript,
    interimTranscript,
    isListening,
    isSupported: isSpeechRecognitionSupported,
    error: recognitionError,
    audioLevel,
    startListening,
    stopListening,
    resetTranscript,
  } = useSpeechToText({
    continuous: false,
    interimResults: true,
    language: settings.recognitionLanguage,
    autoStop: true,
    silenceMs: settings.silenceMs,
    maxEmptyRounds: settings.maxEmptyRounds,
    onError: (err) => setError(err),
  })

  // Speech synthesis
  const {
    speak,
    cancel,
    isSpeaking: isSpeakingSynced,
    isSupported: isSpeechSynthesisSupported,
    error: synthesisError,
  } = useSpeechSynthesis()

  // Load voices
  useEffect(() => {
    const loadVoices = () => {
      const availableVoices = window.speechSynthesis.getVoices()
      if (availableVoices.length > 0) {
        setVoices(availableVoices)
      }
    }
    loadVoices()
    window.speechSynthesis.onvoiceschanged = loadVoices
    return () => { window.speechSynthesis.onvoiceschanged = null }
  }, [])

  // Load conversations on mount
  useEffect(() => {
    let mounted = true
    const loadConversations = async () => {
      try {
        const res = await fetch("/api/voice-assistant/conversations")
        if (!res.ok) throw new Error("Failed to load conversations")
        const data = await res.json()
        if (mounted) {
          setConversations(data.conversations || [])
          if (data.conversations?.length > 0) {
            // Open the most recent conversation
            setConversationId(data.conversations[0].id)
          }
        }
      } catch (err) {
        console.error("[Voice Assistant] Failed to load conversations:", err)
      } finally {
        if (mounted) setIsLoadingConversations(false)
      }
    }
    loadConversations()
    return () => { mounted = false }
  }, [])

  // Load messages when conversationId changes
  useEffect(() => {
    let mounted = true
    const loadMessages = async () => {
      if (!conversationId) {
        if (mounted) setMessages([])
        if (mounted) setIsLoadingMessages(false)
        return
      }
      if (mounted) setIsLoadingMessages(true)
      try {
        const res = await fetch(`/api/voice-assistant/conversations/${conversationId}`)
        if (!res.ok) throw new Error("Failed to load messages")
        const data = await res.json()
        if (mounted) {
          const msgs = (data.conversation?.messages || []).map((m: { id: string; role: string; content: string; timestamp: string }) => ({
            id: m.id,
            role: m.role,
            content: m.content,
            timestamp: m.timestamp,
            failed: false,
            retryable: false,
          }))
          setMessages(msgs)
        }
      } catch (err) {
        console.error("[Voice Assistant] Failed to load messages:", err)
        if (mounted) setError("Failed to load conversation")
      } finally {
        if (mounted) setIsLoadingMessages(false)
      }
    }
    loadMessages()
    return () => { mounted = false }
  }, [conversationId])

  // Persist settings
  useEffect(() => {
    saveSettings(settings)
  }, [settings])

  // Settings setters
  const setSpeakReplies = useCallback((enabled: boolean) => {
    setSettings(prev => ({ ...prev, speakReplies: enabled }))
  }, [])
  const setHandsFree = useCallback((enabled: boolean) => {
    setSettings(prev => ({ ...prev, handsFree: enabled }))
  }, [])
  const setSelectedVoice = useCallback((voice: SpeechSynthesisVoice | null) => {
    setSettings(prev => ({ ...prev, selectedVoice: voice?.name || null }))
  }, [])
  const setRecognitionLanguage = useCallback((lang: string) => {
    setSettings(prev => ({ ...prev, recognitionLanguage: lang }))
  }, [])
  const setSpeechRate = useCallback((rate: number) => {
    setSettings(prev => ({ ...prev, speechRate: rate }))
  }, [])
  const setSpeechPitch = useCallback((pitch: number) => {
    setSettings(prev => ({ ...prev, speechPitch: pitch }))
  }, [])
  const setVoiceVolume = useCallback((volume: number) => {
    setSettings(prev => ({ ...prev, voiceVolume: volume }))
  }, [])
  const setSilenceMs = useCallback((ms: number) => {
    setSettings(prev => ({ ...prev, silenceMs: ms }))
  }, [])
  const setMaxEmptyRounds = useCallback((rounds: number) => {
    setSettings(prev => ({ ...prev, maxEmptyRounds: rounds }))
  }, [])

  // Create new conversation (lazy - only when first message sent)
  const createConversation = useCallback(async (): Promise<string> => {
    try {
      const res = await fetch("/api/voice-assistant/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "Voice Assistant Chat" }),
      })
      if (!res.ok) throw new Error("Failed to create conversation")
      const data = await res.json()
      const newId = data.conversation?.id
      if (newId) {
        setConversations(prev => [data.conversation, ...prev])
        return newId
      }
      throw new Error("No conversation ID returned")
    } catch (err) {
      console.error("[Voice Assistant] Create conversation error:", err)
      throw err
    }
  }, [])

  // Handle new conversation (clear local state, don't create on server yet)
  const handleNewConversation = useCallback(() => {
    setConversationId(null)
    setMessages([])
    setError(null)
    setErrorCode(null)
    setErrorProvider(null)
    setErrorModel(null)
    setHealthInfo(null)
    setIsProcessing(false)
    isProcessingRef.current = false
    cancel()
    stopListening()
    resetTranscript()
  }, [cancel, stopListening, resetTranscript])

  // Select conversation
  const handleSelectConversation = useCallback((id: string) => {
    setConversationId(id)
  }, [])

  // Delete conversation
  const handleDeleteConversation = useCallback(async (id: string) => {
    try {
      const res = await fetch(`/api/voice-assistant/conversations/${id}`, {
        method: "DELETE",
      })
      if (!res.ok) throw new Error("Failed to delete conversation")
      setConversations(prev => prev.filter(c => c.id !== id))
      if (conversationId === id) {
        const remaining = conversations.filter(c => c.id !== id)
        if (remaining.length > 0) {
          setConversationId(remaining[0].id)
        } else {
          handleNewConversation()
        }
      }
    } catch (err) {
      console.error("[Voice Assistant] Delete conversation error:", err)
      setError("Failed to delete conversation")
    }
  }, [conversationId, conversations, handleNewConversation])

  // Stop all operations
  const handleStop = useCallback(() => {
    stopListening()
    cancel()
    setIsProcessing(false)
    isProcessingRef.current = false
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }
    setIsSpeaking(false)
    setSpeakingMessageId(null)
    speakQueueRef.current = []
    isSpeakingQueueRef.current = false
    if (retryTimeoutRef.current) {
      clearTimeout(retryTimeoutRef.current)
      retryTimeoutRef.current = null
    }
  }, [stopListening, cancel])

  // Fetch health info for error banner - defined early to avoid hoisting issues
  const fetchHealthInfo = useCallback(async () => {
    try {
      const res = await fetch("/api/voice-assistant/health")
      if (res.ok) {
        const data = await res.json()
        setHealthInfo({
          provider: data.provider,
          model: data.model,
          source: data.source,
        })
      }
    } catch {
      // Ignore health check errors
    }
  }, [])

  // Speak response with sentence-level chunking - defined early to avoid hoisting issues
  const speakResponse = useCallback(async (text: string) => {
    const cleanText = stripMarkdownForSpeech(text)
    const sentences = splitIntoSentences(cleanText)
    
    if (sentences.length === 0) return

    setIsSpeaking(true)
    speakQueueRef.current = sentences
    isSpeakingQueueRef.current = true

    const processQueue = async () => {
      while (speakQueueRef.current.length > 0 && isSpeakingQueueRef.current) {
        const sentence = speakQueueRef.current.shift()!
        if (!sentence.trim()) continue

        try {
          await new Promise<void>((resolve, reject) => {
            speak(sentence, {
              voice: voices.find(v => v.name === settings.selectedVoice) || null,
              rate: settings.speechRate,
              pitch: settings.speechPitch,
              volume: settings.voiceVolume,
              onEnd: resolve,
              onError: reject,
            })
          })
        } catch {
          // Continue with next sentence even if one fails
        }
      }
      setIsSpeaking(false)
      isSpeakingQueueRef.current = false
    }

    await processQueue()
  }, [settings, voices, speak])

  // Send text message with timeout and retry support
  const handleSendText = useCallback(async (text?: string) => {
    const messageText = text || ""
    if (!messageText.trim() && !text) return

    // Lazy create conversation if needed
    let currentConvId = conversationId
    if (!currentConvId) {
      try {
        currentConvId = await createConversation()
        setConversationId(currentConvId)
      } catch (err) {
        setError("Failed to create conversation")
        return
      }
    }

    // Add user message immediately (optimistic) with retryable flag
    const userMessage: VoiceMessage = {
      role: "user",
      content: messageText.trim(),
      timestamp: new Date().toISOString(),
      failed: false,
      retryable: false,
    }
    setMessages(prev => [...prev, userMessage])

    // Store for potential retry
    pendingUserMessageRef.current = messageText.trim()

    // Set processing state
    setIsProcessing(true)
    isProcessingRef.current = true
    setError(null)
    setErrorCode(null)
    setErrorProvider(null)
    setErrorModel(null)

    try {
      abortControllerRef.current = new AbortController()
      const abortSignal = abortControllerRef.current.signal

      // Add a 35s hard timeout on the client side
      const timeoutMs = 35000
      const timeoutId = setTimeout(() => {
        abortControllerRef.current?.abort()
      }, timeoutMs)

      const res = await fetch(`/api/voice-assistant/conversations/${currentConvId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: messageText.trim() }),
        signal: abortSignal,
      })

      clearTimeout(timeoutId)

      const data = await res.json()

      if (!res.ok) {
        // Handle AI errors with specific codes
        const errorMsg = data.error || `Failed to send message: ${res.status}`
        const errorCode = data.code || 'UNKNOWN_ERROR'
        const provider = data.provider || null
        const model = data.model || null

        setError(errorMsg)
        setErrorCode(errorCode)
        setErrorProvider(provider)
        setErrorModel(model)

        // Mark user message as failed and retryable
        setMessages(prev => prev.map((m, i) => 
          i === prev.length - 1 ? { ...m, failed: true, retryable: true } : m
        ))

        // Fetch health info for error banner
        fetchHealthInfo()
        return
      }

      // Add assistant message
      const assistantMessage: VoiceMessage = {
        role: "assistant",
        content: data.response,
        timestamp: new Date().toISOString(),
        failed: false,
        retryable: false,
      }
      setMessages(prev => [...prev, assistantMessage])

      // Speak the response if enabled
      if (settings.speakReplies && data.response) {
        await speakResponse(data.response)
      }

      // Auto-listen if hands-free mode
      if (settings.handsFree) {
        setTimeout(() => startListening(), 500)
      }

    } catch (err) {
      if (err instanceof Error && err.name !== "AbortError") {
        setError(err.message)
        setErrorCode('CLIENT_ERROR')
        // Mark user message as failed and retryable
        setMessages(prev => prev.map((m, i) => 
          i === prev.length - 1 ? { ...m, failed: true, retryable: true } : m
        ))
        fetchHealthInfo()
      } else if (err instanceof Error && err.name === "AbortError") {
        setError("The AI took too long to respond. Please try again.")
        setErrorCode('TIMEOUT')
        // Mark user message as failed and retryable
        setMessages(prev => prev.map((m, i) => 
          i === prev.length - 1 ? { ...m, failed: true, retryable: true } : m
        ))
        fetchHealthInfo()
      }
    } finally {
      setIsProcessing(false)
      isProcessingRef.current = false
    }
  }, [conversationId, createConversation, settings.speakReplies, settings.handsFree, startListening, speakResponse, fetchHealthInfo])

  // Retry the last failed message
  const handleRetry = useCallback(async () => {
    const lastUserMessage = [...messages].reverse().find(m => m.role === 'user' && m.failed && m.retryable)
    if (lastUserMessage) {
      await handleSendText(lastUserMessage.content)
    }
  }, [messages, handleSendText])

  // Speak a specific response (from message bubble)
  const handleSpeakResponse = useCallback(async (text: string) => {
    await speakResponse(text)
  }, [speakResponse])

  // Stop speaking
  const handleStopSpeaking = useCallback(() => {
    cancel()
    isSpeakingQueueRef.current = false
    speakQueueRef.current = []
    setIsSpeaking(false)
  }, [cancel])

  // Handle voice input
  const handleVoiceInput = useCallback(() => {
    if (isListening) {
      stopListening()
      if (transcript.trim()) {
        handleSendText(transcript)
        resetTranscript()
      }
    } else {
      resetTranscript()
      startListening()
    }
  }, [isListening, transcript, handleSendText, stopListening, startListening, resetTranscript])

  // Clear error
  const clearError = useCallback(() => {
    setError(null)
    setErrorCode(null)
    setErrorProvider(null)
    setErrorModel(null)
    setHealthInfo(null)
  }, [])

  // Voice state for UI - derived from actual React state, not refs
  const voiceState = (isListening ? "listening" : 
    isProcessing ? "thinking" : 
    isSpeaking ? "speaking" : 
    error ? "error" : "idle") as "idle" | "listening" | "thinking" | "speaking" | "error"

  // Check if voice is supported
  const isVoiceSupported = isSpeechRecognitionSupported && isSpeechSynthesisSupported

  return {
    // Data
    conversationId,
    messages,
    conversations,
    voices,
    isVoiceSupported,
    healthInfo,
    
    // State
    voiceState,
    inputText: "",
    setInputText: () => {},
    selectedVoice: voices.find(v => v.name === settings.selectedVoice) || null,
    setSelectedVoice,
    inputMode: "voice" as const,
    setInputMode: () => {},
    showSettings: false,
    setShowSettings: () => {},
    showHistory: false,
    setShowHistory: () => {},
    speakReplies: settings.speakReplies,
    setSpeakReplies,
    handsFree: settings.handsFree,
    setHandsFree,
    recognitionLanguage: settings.recognitionLanguage,
    setRecognitionLanguage,
    speechRate: settings.speechRate,
    setSpeechRate,
    speechPitch: settings.speechPitch,
    setSpeechPitch,
    voiceVolume: settings.voiceVolume,
    setVoiceVolume,
    silenceMs: settings.silenceMs,
    setSilenceMs,
    maxEmptyRounds: settings.maxEmptyRounds,
    setMaxEmptyRounds,
    error,
    errorCode,
    errorProvider,
    errorModel,
    setError,
    isProcessing,
    streamingMessage: null,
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
    isSpeaking: isSpeaking,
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
    handleRetry,
    setConversationId,
    setVoices,
  }
}

// Import speech helpers (they're pure functions, safe to import here)
import { splitIntoSentences, stripMarkdownForSpeech } from "@/lib/voice/speech-helpers"