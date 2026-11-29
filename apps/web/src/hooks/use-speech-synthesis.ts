"use client"

import { useState, useCallback, useEffect, useRef } from "react"
import { splitIntoSentences, stripMarkdownForSpeech } from "@/lib/voice/speech-helpers"

interface SpeechSynthesisOptions {
  voice?: SpeechSynthesisVoice | null
  rate?: number
  pitch?: number
  volume?: number
  lang?: string
  onStart?: () => void
  onEnd?: () => void
  onError?: (error: string) => void
  onBoundary?: (event: SpeechSynthesisEvent) => void
}

interface SpeechQueueItem {
  text: string
  options: SpeechSynthesisOptions
  resolve: (value: { ok: boolean; reason?: string }) => void
}

interface UseSpeechSynthesisReturn {
  /** Speak text (queued, returns promise that resolves on end/error) */
  speak: (text: string, options?: SpeechSynthesisOptions) => Promise<{ ok: boolean; reason?: string }>
  /** Speak multiple sentences sequentially without canceling between them */
  speakAll: (sentences: string[], options?: SpeechSynthesisOptions) => Promise<{ ok: boolean; reason?: string }[]>
  /** Cancel current speech and clear queue */
  cancel: () => void
  /** Pause current speech */
  pause: () => void
  /** Resume paused speech */
  resume: () => void
  /** Whether currently speaking */
  isSpeaking: boolean
  /** Whether browser supports speech synthesis */
  isSupported: boolean
  /** Last error if any */
  error: string | null
}

/**
 * Speech synthesis hook with proper queue management, voice selection, and robust error handling.
 * 
 * Key improvements:
 * - speak() returns a Promise that ALWAYS settles (resolves on end, resolves with error info on error, or via watchdog)
 * - speakAll() queues sentences and speaks them sequentially WITHOUT cancel() between them
 * - Keeps utterance references to prevent GC issues
 * - Calls speechSynthesis.resume() before speaking
 * - Watchdog ensures promise settles even if browser events don't fire
 * - Proper voice selection with fallback logic
 */
export function useSpeechSynthesis(): UseSpeechSynthesisReturn {
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [isSupported, setIsSupported] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])

  // Refs for queue management and avoiding stale closures
  const queueRef = useRef<SpeechQueueItem[]>([])
  const currentUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null)
  const isProcessingQueueRef = useRef(false)
  const isSupportedRef = useRef(false)
  const watchdogTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Check browser support synchronously (no stale state)
  const checkSupport = useCallback(() => {
    const supported = typeof window !== "undefined" && "speechSynthesis" in window
    isSupportedRef.current = supported
    setIsSupported(supported)
    return supported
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

  // Check support on mount
  useEffect(() => {
    checkSupport()
  }, [checkSupport])

  // Clear watchdog timer
  const clearWatchdog = useCallback(() => {
    if (watchdogTimerRef.current) {
      clearTimeout(watchdogTimerRef.current)
      watchdogTimerRef.current = null
    }
  }, [])

  // Pick best matching voice
  const pickVoice = useCallback((
    preferredVoice: SpeechSynthesisVoice | null,
    lang: string
  ): SpeechSynthesisVoice | null => {
    const availableVoices = window.speechSynthesis.getVoices()
    if (availableVoices.length === 0) return null

    // If specific voice requested and available, use it
    if (preferredVoice) {
      const exact = availableVoices.find(v => v.name === preferredVoice.name && v.lang === preferredVoice.lang)
      if (exact) return exact
      // Fallback to same name different lang
      const byName = availableVoices.find(v => v.name === preferredVoice.name)
      if (byName) return byName
    }

    // Find voice matching language
    const langPrefix = lang.split('-')[0]
    const langVoices = availableVoices.filter(v => v.lang.startsWith(langPrefix))
    
    if (langVoices.length === 0) {
      // Fallback to any voice with matching base language
      const baseVoices = availableVoices.filter(v => v.lang.split('-')[0] === langPrefix)
      if (baseVoices.length > 0) return baseVoices[0]
    }

    // Prefer natural/neural/google voices
    const preferred = langVoices.find(v => 
      v.name.toLowerCase().includes('natural') ||
      v.name.toLowerCase().includes('neural') ||
      v.name.toLowerCase().includes('google') ||
      v.name.toLowerCase().includes('microsoft') ||
      v.name.toLowerCase().includes('enhanced')
    )
    if (preferred) return preferred

    // Default voice for language
    const def = langVoices.find(v => v.default)
    if (def) return def

    return langVoices[0] || availableVoices[0]
  }, [])

  // Process the speech queue
  const processQueue = useCallback(async () => {
    if (isProcessingQueueRef.current || queueRef.current.length === 0) return
    
    isProcessingQueueRef.current = true
    setIsSpeaking(true)

    while (queueRef.current.length > 0) {
      const item = queueRef.current.shift()!
      const { text, options, resolve } = item

      if (!text.trim()) {
        resolve({ ok: true, reason: 'empty' })
        continue
      }

      // Clean text for speech
      const cleanText = stripMarkdownForSpeech(text)
      if (!cleanText.trim()) {
        resolve({ ok: true, reason: 'empty_after_clean' })
        continue
      }

      // Split into sentences for better control
      const sentences = splitIntoSentences(cleanText)
      
      for (const sentence of sentences) {
        if (!sentence.trim()) continue

        await new Promise<{ ok: boolean; reason?: string }>((resolve) => {
          if (!checkSupport()) {
            resolve({ ok: false, reason: 'not_supported' })
            return
          }

          // Resume before speaking (handles paused state)
          try {
            window.speechSynthesis.resume()
          } catch {}

          const utterance = new SpeechSynthesisUtterance(sentence)
          
          // Voice selection
          const voice = pickVoice(options.voice ?? null, options.lang ?? 'en-US')
          if (voice) utterance.voice = voice

          // Apply options
          utterance.rate = options.rate ?? 1
          utterance.pitch = options.pitch ?? 1
          utterance.volume = options.volume ?? 1
          if (options.lang) utterance.lang = options.lang

          // Watchdog timer - ensures promise settles even if events don't fire
          const watchdog = setTimeout(() => {
            if (currentUtteranceRef.current === utterance) {
              // Utterance seems stuck
              try {
                window.speechSynthesis.cancel()
              } catch {}
              resolve({ ok: false, reason: 'watchdog_timeout' })
            }
          }, 30000) // 30 second watchdog

          utterance.onstart = () => {
            if (options.onStart) options.onStart()
          }

          utterance.onend = () => {
            clearTimeout(watchdog)
            if (options.onEnd) options.onEnd()
            resolve({ ok: true, reason: 'end' })
          }

          utterance.onerror = (event: SpeechSynthesisErrorEvent) => {
            clearTimeout(watchdog)
            const errorMessage = getErrorMessage(event.error)
            if (options.onError) options.onError(errorMessage)
            resolve({ ok: false, reason: errorMessage })
          }

          utterance.onboundary = (event: SpeechSynthesisEvent) => {
            if (options.onBoundary) options.onBoundary(event)
          }

          // Keep reference to prevent GC
          currentUtteranceRef.current = utterance

          try {
            window.speechSynthesis.speak(utterance)
          } catch (err) {
            clearTimeout(watchdog)
            resolve({ ok: false, reason: 'speak_failed' })
          }
        })
      }

      resolve({ ok: true, reason: 'completed' })
    }

    isProcessingQueueRef.current = false
    setIsSpeaking(false)
  }, [])

  // Main speak function - queues and returns promise
  const speak = useCallback((
    text: string,
    options: SpeechSynthesisOptions = {}
  ): Promise<{ ok: boolean; reason?: string }> => {
    return new Promise((resolve) => {
      queueRef.current.push({ text, options, resolve })
      if (!isProcessingQueueRef.current) {
        processQueue()
      }
    })
  }, [processQueue])

  // speakAll - queues multiple sentences and speaks sequentially
  const speakAll = useCallback((
    sentences: string[],
    options: SpeechSynthesisOptions = {}
  ): Promise<{ ok: boolean; reason?: string }[]> => {
    const promises = sentences.map(sentence => 
      speak(sentence, options)
    )
    return Promise.all(promises)
  }, [speak])

  // Cancel current speech and clear queue
  const cancel = useCallback(() => {
    queueRef.current = []
    isProcessingQueueRef.current = false
    
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel()
    }
    
    setIsSpeaking(false)
    currentUtteranceRef.current = null
  }, [])

  // Pause current speech
  const pause = useCallback(() => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.pause()
    }
  }, [])

  // Resume paused speech
  const resume = useCallback(() => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.resume()
    }
  }, [])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel()
      }
      if (watchdogTimerRef.current) {
        clearTimeout(watchdogTimerRef.current)
      }
    }
  }, [])

  return {
    speak,
    speakAll,
    cancel,
    pause,
    resume,
    isSpeaking,
    isSupported: isSupportedRef.current,
    error
  }
}

function getErrorMessage(error: SpeechSynthesisErrorCode): string {
  switch (error) {
    case "canceled":
      return "Speech synthesis was canceled"
    case "interrupted":
      return "Speech synthesis was interrupted"
    case "audio-busy":
      return "Audio system is busy"
    case "audio-hardware":
      return "Audio hardware error"
    case "network":
      return "Network error during speech synthesis"
    case "synthesis-unavailable":
      return "Speech synthesis unavailable"
    case "synthesis-failed":
      return "Speech synthesis failed"
    case "language-unavailable":
      return "Language not available for synthesis"
    case "voice-unavailable":
      return "Selected voice unavailable"
    case "text-too-long":
      return "Text too long for synthesis"
    case "invalid-argument":
      return "Invalid argument for synthesis"
    default:
      return `Speech synthesis error: ${error}`
  }
}