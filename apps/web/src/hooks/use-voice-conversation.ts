"use client"

import { useState, useCallback, useEffect, useRef } from "react"
import { useSpeechToText } from "./use-speech-to-text"
import { useSpeechSynthesis } from "./use-speech-synthesis"
import type { Message, Conversation } from "@/components/voice-assistant/types"

const STORAGE_KEY = "alex-voice-conversations"
const CURRENT_CONVERSATION_KEY = "alex-current-conversation"

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
}

function getStoredConversations(): Conversation[] {
  if (typeof window === "undefined") return []
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return stored ? JSON.parse(stored) : []
  } catch {
    return []
  }
}

function saveConversations(conversations: Conversation[]): void {
  if (typeof window === "undefined") return
  localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations))
}

function getStoredCurrentConversation(): string | null {
  if (typeof window === "undefined") return null
  return localStorage.getItem(CURRENT_CONVERSATION_KEY)
}

function setStoredCurrentConversation(id: string | null): void {
  if (typeof window === "undefined") return
  if (id) {
    localStorage.setItem(CURRENT_CONVERSATION_KEY, id)
  } else {
    localStorage.removeItem(CURRENT_CONVERSATION_KEY)
  }
}

export function useVoiceConversation() {
  // Conversation state
  const [conversationId, setConversationIdState] = useState<string | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])

  // Voice settings
  const [selectedVoice, setSelectedVoice] = useState<SpeechSynthesisVoice | null>(null)
  const [inputMode, setInputMode] = useState<"voice" | "text">("voice")
  const [showSettings, setShowSettings] = useState(false)
  const [showHistory, setShowHistory] = useState(false)
  const [speakReplies, setSpeakReplies] = useState(true)
  const [handsFree, setHandsFree] = useState(false)
  const [recognitionLanguage, setRecognitionLanguage] = useState("en-US")
  const [speechRate, setSpeechRate] = useState(1)
  const [speechPitch, setSpeechPitch] = useState(1)
  const [voiceVolume, setVoiceVolume] = useState(1)

  // Processing state
  const [isProcessing, setIsProcessing] = useState(false)
  const [streamingMessage, setStreamingMessage] = useState<string | null>(null)
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Refs
  const isProcessingRef = useRef(false)
  const abortControllerRef = useRef<AbortController | null>(null)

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
    language: recognitionLanguage,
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

  // Load conversations on mount
  useEffect(() => {
    const stored = getStoredConversations()
    setConversations(stored)
    
    const currentId = getStoredCurrentConversation()
    if (currentId && stored.some(c => c.id === currentId)) {
      setConversationIdState(currentId)
      loadConversation(currentId)
    } else if (stored.length > 0) {
      // Create new conversation
      handleNewConversation()
    } else {
      // Create initial conversation
      handleNewConversation()
    }
  }, [])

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

  // Load a conversation
  const loadConversation = useCallback((id: string) => {
    const conv = conversations.find(c => c.id === id)
    if (conv) {
      // For now, we'll store messages in localStorage per conversation
      try {
        const stored = localStorage.getItem(`alex-conversation-${id}`)
        if (stored) {
          setMessages(JSON.parse(stored))
        } else {
          setMessages([])
        }
      } catch {
        setMessages([])
      }
    }
  }, [conversations])

  // Save messages for current conversation
  useEffect(() => {
    if (conversationId) {
      localStorage.setItem(`alex-conversation-${conversationId}`, JSON.stringify(messages))
      // Update conversation in list
      setConversations(prev => prev.map(c => 
        c.id === conversationId 
          ? { ...c, updatedAt: new Date().toISOString(), messageCount: messages.length }
          : c
      ))
    }
  }, [messages, conversationId])

  // Set conversation ID
  const setConversationId = useCallback((id: string) => {
    setConversationIdState(id)
    setStoredCurrentConversation(id)
    loadConversation(id)
  }, [loadConversation])

  // Create new conversation
  const handleNewConversation = useCallback(() => {
    const newId = generateId()
    const newConversation: Conversation = {
      id: newId,
      title: "New Conversation",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      messageCount: 0,
    }
    setConversations(prev => [...prev, newConversation])
    saveConversations([...getStoredConversations(), newConversation])
    setConversationIdState(newId)
    setStoredCurrentConversation(newId)
    setMessages([])
    setStreamingMessage(null)
    setSpeakingMessageId(null)
    setError(null)
  }, [])

  // Delete conversation
  const handleDeleteConversation = useCallback((id: string) => {
    setConversations(prev => prev.filter(c => c.id !== id))
    const stored = getStoredConversations().filter(c => c.id !== id)
    saveConversations(stored)
    localStorage.removeItem(`alex-conversation-${id}`)
    
    if (conversationId === id) {
      const remaining = stored
      if (remaining.length > 0) {
        setConversationIdState(remaining[0].id)
        setStoredCurrentConversation(remaining[0].id)
        loadConversation(remaining[0].id)
      } else {
        handleNewConversation()
      }
    }
  }, [conversationId, loadConversation, handleNewConversation])

  // Select conversation
  const handleSelectConversation = useCallback((id: string) => {
    setConversationId(id)
  }, [setConversationId])

  // Stop all current operations
  const handleStop = useCallback(() => {
    stopListening()
    cancel()
    setIsProcessing(false)
    isProcessingRef.current = false
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }
    setStreamingMessage(null)
    setSpeakingMessageId(null)
  }, [stopListening, cancel])

  // Send text message
  const handleSendText = useCallback(async (text?: string) => {
    const messageText = text || ""
    if (!messageText.trim() && !text) return

    // Add user message
    const userMessage: Message = {
      role: "user",
      content: messageText,
      timestamp: new Date().toISOString(),
    }
    setMessages(prev => [...prev, userMessage])

    // Reset input
    // Note: The parent component manages inputText state

    // Set processing state
    setIsProcessing(true)
    isProcessingRef.current = true

    try {
      // Call the streaming API
      abortControllerRef.current = new AbortController()
      
      const response = await fetch(`/api/voice-assistant/conversations/${conversationId}/messages/stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: messageText }),
        signal: abortControllerRef.current.signal,
      })

      if (!response.ok) {
        throw new Error(`Failed to send message: ${response.status}`)
      }

      // Read streaming response
      const reader = response.body?.getReader()
      if (!reader) throw new Error("No response body")

      let fullResponse = ""
      const decoder = new TextDecoder()

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const chunk = decoder.decode(value, { stream: true })
        // Parse SSE format
        const lines = chunk.split("\n")
        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const data = line.slice(6)
            if (data === "[DONE]") continue
            try {
              const parsed = JSON.parse(data)
              if (parsed.content) {
                fullResponse += parsed.content
                setStreamingMessage(fullResponse)
              }
            } catch {}
          }
        }
      }

      // Add assistant message to history
      const assistantMessage: Message = {
        role: "assistant",
        content: fullResponse,
        timestamp: new Date().toISOString(),
      }
      setMessages(prev => [...prev, assistantMessage])
      setStreamingMessage(null)

      // Speak the response if enabled
      if (speakReplies && fullResponse) {
        setSpeakingMessageId(assistantMessage.timestamp)
        speak(fullResponse, {
          voice: selectedVoice,
          rate: speechRate,
          pitch: speechPitch,
          volume: voiceVolume,
          onEnd: () => setSpeakingMessageId(null),
        })
      }

      // Auto-listen if hands-free mode
      if (handsFree) {
        setTimeout(() => startListening(), 500)
      }

    } catch (err) {
      if (err instanceof Error && err.name !== "AbortError") {
        setError(err.message)
      }
    } finally {
      setIsProcessing(false)
      isProcessingRef.current = false
    }
  }, [conversationId, speakReplies, selectedVoice, speechRate, speechPitch, voiceVolume, handsFree, speak, startListening])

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

  // Speak a specific response
  const handleSpeakResponse = useCallback((text: string) => {
    setSpeakingMessageId(text) // Using text as ID for now
    speak(text, {
      voice: selectedVoice,
      rate: speechRate,
      pitch: speechPitch,
      volume: voiceVolume,
      onEnd: () => setSpeakingMessageId(null),
    })
  }, [speak, selectedVoice, speechRate, speechPitch, voiceVolume])

  // Stop speaking
  const handleStopSpeaking = useCallback(() => {
    cancel()
    setSpeakingMessageId(null)
  }, [cancel])

  // Clear error
  const clearError = useCallback(() => {
    setError(null)
  }, [])

  // Voice state for the orb
  const voiceState = (isListening ? "listening" : 
    isProcessing ? "thinking" : 
    isSpeakingSynced ? "speaking" : 
    error ? "error" : "idle") as "idle" | "listening" | "thinking" | "speaking" | "error"

  return {
    // Data
    conversationId,
    messages,
    conversations,
    voices,
    isVoiceSupported: isSpeechRecognitionSupported && isSpeechSynthesisSupported,
    
    // State
    voiceState,
    inputText: "", // Managed by parent
    setInputText: () => {}, // Managed by parent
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
  }
}