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

export function useVoiceConversation() {
  // Voice settings (persisted in localStorage)
  const [settings, setSettings] = useState<VoiceSettings>(() => loadSettings())
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])

  // Conversation state (server as source of truth)
  const [conversationId, setConversationId] = useState<string | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [isLoadingConversations, setIsLoadingConversations] = useState(true)
  const [isLoadingMessages, setIsLoadingMessages] = useState(false)

  // Processing state
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null)

  // Refs
  const abortControllerRef = useRef<AbortController | null>(null)
  const isProcessingRef = useRef(false)
  const speakQueueRef = useRef<string[]>([])
  const isSpeakingQueueRef = useRef(false)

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
    if (!conversationId) {
      setMessages([])
      return
    }
    let mounted = true
    setIsLoadingMessages(true)
    const loadMessages = async () => {
      try {
        const res = await fetch(`/api/voice-assistant/conversations/${conversationId}`)
        if (!res.ok) throw new Error("Failed to load messages")
        const data = await res.json()
        if (mounted) {
          setMessages((data.conversation?.messages || []).map((m: any) => ({
            id: m.id,
            role: m.role,
            content: m.content,
            timestamp: m.timestamp,
          })))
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
        const remaining = getConversations().filter(c => c.id !== id)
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
  }, [conversationId, handleNewConversation])

  // Helper to get current conversations
  const getConversations = useCallback(() => conversations, [conversations])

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
  }, [stopListening, cancel])

  // Send text message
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

    // Add user message immediately (optimistic)
    const userMessage: Message = {
      role: "user",
      content: messageText.trim(),
      timestamp: new Date().toISOString(),
    }
    setMessages(prev => [...prev, userMessage])

    // Set processing state
    setIsProcessing(true)
    isProcessingRef.current = true
    setError(null)

    try {
      abortControllerRef.current = new AbortController()

      const res = await fetch(`/api/voice-assistant/conversations/${currentConvId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: messageText.trim() }),
        signal: abortControllerRef.current.signal,
      })

      const data = await res.json()

      if (!res.ok) {
        // Handle AI errors with specific codes
        const errorMsg = data.error || `Failed to send message: ${res.status}`
        setError(errorMsg)
        // Remove optimistic user message on error
        setMessages(prev => prev.slice(0, -1))
        return
      }

      // Add assistant message
      const assistantMessage: Message = {
        role: "assistant",
        content: data.response,
        timestamp: new Date().toISOString(),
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
        // Remove optimistic user message on error
        setMessages(prev => prev.slice(0, -1))
      }
    } finally {
      setIsProcessing(false)
      isProcessingRef.current = false
    }
  }, [conversationId, createConversation, settings.speakReplies, settings.handsFree, startListening])

  // Speak response with sentence-level chunking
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
  }, [])

  // Voice state for UI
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
    error,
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
    setConversationId,
    setVoices,
  }
}

// Import speech helpers (they're pure functions, safe to import here)
import { splitIntoSentences, stripMarkdownForSpeech } from "@/lib/voice/speech-helpers"