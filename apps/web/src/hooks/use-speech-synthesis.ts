"use client"

import { useState, useCallback, useEffect } from "react"

interface SpeechSynthesisOptions {
  voice?: SpeechSynthesisVoice | null
  rate?: number
  pitch?: number
  volume?: number
  /** Queue after whatever is already speaking instead of cancelling it first. */
  append?: boolean
  onStart?: () => void
  onEnd?: () => void
  onError?: (error: string) => void
  onBoundary?: (event: SpeechSynthesisEvent) => void
}

interface UseSpeechSynthesisReturn {
  speak: (text: string, options?: SpeechSynthesisOptions) => void
  cancel: () => void
  pause: () => void
  resume: () => void
  isSpeaking: boolean
  isSupported: boolean
  error: string | null
}

function hasSynth(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window
}

export function useSpeechSynthesis(): UseSpeechSynthesisReturn {
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [isSupported, setIsSupported] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setIsSupported(hasSynth())
  }, [])

  const cancel = useCallback(() => {
    if (hasSynth()) window.speechSynthesis.cancel()
    setIsSpeaking(false)
  }, [])

  // IMPORTANT: support is checked at call time via hasSynth(). The old version read the
  // `isSupported` state inside a useCallback with [] deps, so it was frozen at `false`
  // and speak() returned early forever (no audio, and onEnd/onError never fired, which
  // left the UI stuck on "Thinking..." / "Stop speaking").
  const speak = useCallback((text: string, options: SpeechSynthesisOptions = {}) => {
    if (!hasSynth()) {
      const msg = "Speech synthesis is not supported in this browser"
      setError(msg)
      options.onError?.(msg)
      return
    }
    if (!text.trim()) {
      options.onEnd?.()
      return
    }

    const synth = window.speechSynthesis
    if (!options.append) synth.cancel()
    if (synth.paused) synth.resume() // Chrome can get stuck in a paused state

    const utterance = new SpeechSynthesisUtterance(text)
    if (options.voice) utterance.voice = options.voice
    utterance.rate = options.rate ?? 1
    utterance.pitch = options.pitch ?? 1
    utterance.volume = options.volume ?? 1

    utterance.onstart = () => {
      setIsSpeaking(true)
      options.onStart?.()
    }
    utterance.onend = () => {
      if (!synth.speaking && !synth.pending) setIsSpeaking(false)
      options.onEnd?.()
    }
    utterance.onerror = (event: SpeechSynthesisErrorEvent) => {
      if (!synth.speaking && !synth.pending) setIsSpeaking(false)
      // A cancel/interrupt is normal (user pressed stop / barge-in), not an error.
      if (event.error === "canceled" || event.error === "interrupted") {
        options.onEnd?.()
        return
      }
      const msg = getErrorMessage(event.error)
      setError(msg)
      options.onError?.(msg)
    }
    utterance.onboundary = (event: SpeechSynthesisEvent) => options.onBoundary?.(event)

    try {
      synth.speak(utterance)
    } catch {
      const msg = "Failed to start speech synthesis"
      setError(msg)
      options.onError?.(msg)
    }
  }, [])

  const pause = useCallback(() => {
    if (hasSynth()) window.speechSynthesis.pause()
  }, [])

  const resume = useCallback(() => {
    if (hasSynth()) window.speechSynthesis.resume()
  }, [])

  useEffect(() => {
    return () => {
      if (hasSynth()) window.speechSynthesis.cancel()
    }
  }, [])

  return { speak, cancel, pause, resume, isSpeaking, isSupported, error }
}

function getErrorMessage(error: SpeechSynthesisErrorCode): string {
  switch (error) {
    case "audio-busy": return "Audio system is busy"
    case "audio-hardware": return "Audio hardware error"
    case "network": return "Network error during speech synthesis"
    case "synthesis-unavailable": return "Speech synthesis unavailable"
    case "synthesis-failed": return "Speech synthesis failed"
    case "language-unavailable": return "Language not available for synthesis"
    case "voice-unavailable": return "Selected voice unavailable"
    case "text-too-long": return "Text too long for synthesis"
    case "invalid-argument": return "Invalid argument for synthesis"
    default: return `Speech synthesis error: ${error}`
  }
}
