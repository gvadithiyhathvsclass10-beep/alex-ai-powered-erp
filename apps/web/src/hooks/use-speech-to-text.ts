"use client"

import { useState, useEffect, useCallback, useRef } from "react"

interface SpeechRecognitionEvent extends Event {
  resultIndex: number
  results: SpeechRecognitionResultList
}
interface SpeechRecognitionErrorEvent extends Event {
  error: string
  message: string
}
interface SpeechRecognitionResultList {
  length: number
  item(index: number): SpeechRecognitionResult
  [index: number]: SpeechRecognitionResult
}
interface SpeechRecognitionResult {
  length: number
  item(index: number): SpeechRecognitionAlternative
  [index: number]: SpeechRecognitionAlternative
  isFinal: boolean
}
interface SpeechRecognitionAlternative {
  transcript: string
  confidence: number
}
interface SpeechRecognition extends EventTarget {
  continuous: boolean
  interimResults: boolean
  lang: string
  maxAlternatives: number
  serviceURI: string
  grammars: SpeechGrammarList
  start(): void
  stop(): void
  abort(): void
  onstart: ((this: SpeechRecognition, ev: Event) => any) | null
  onend: ((this: SpeechRecognition, ev: Event) => any) | null
  onresult: ((this: SpeechRecognition, ev: SpeechRecognitionEvent) => any) | null
  onerror: ((this: SpeechRecognition, ev: SpeechRecognitionErrorEvent) => any) | null
  onnomatch: ((this: SpeechRecognition, ev: SpeechRecognitionEvent) => any) | null
}
interface SpeechGrammarList {
  length: number
  item(index: number): SpeechGrammar
  [index: number]: SpeechGrammar
  addFromURI(src: string, weight?: number): void
  addFromString(string: string, weight?: number): void
}
interface SpeechGrammar {
  src: string
  weight: number
}
interface WindowWithSpeechRecognition extends Window {
  SpeechRecognition?: { new(): SpeechRecognition }
  webkitSpeechRecognition?: { new(): SpeechRecognition }
  SpeechGrammarList?: { new(): SpeechGrammarList }
  webkitSpeechGrammarList?: { new(): SpeechGrammarList }
}

export interface UseSpeechToTextOptions {
  onResult?: (transcript: string) => void
  onInterim?: (transcript: string) => void
  onStart?: () => void
  onEnd?: () => void
  onError?: (error: string) => void
  continuous?: boolean
  interimResults?: boolean
  language?: string
  autoStop?: boolean
  silenceMs?: number
  onSilenceTimeout?: (text: string) => void
  onRecognitionEnded?: (text: string, hadText: boolean) => void
  onNoSpeech?: () => void
  minTextLength?: number
  maxEmptyRounds?: number
}
export interface UseSpeechToTextReturn {
  transcript: string
  interimTranscript: string
  isListening: boolean
  isSupported: boolean
  error: string | null
  audioLevel: number
  startListening: () => Promise<void>
  stopListening: () => void
  resetTranscript: () => void
  retryListening: () => void
}

export function useSpeechToText({
  onResult, onInterim, onStart, onEnd, onError,
  continuous = false, interimResults = true, language = "en-US", autoStop = true,
  silenceMs = 1500, onSilenceTimeout, onRecognitionEnded, onNoSpeech,
  minTextLength = 2, maxEmptyRounds = 3,
}: UseSpeechToTextOptions = {}): UseSpeechToTextReturn {
  const [transcript, setTranscript] = useState("")
  const [interimTranscript, setInterimTranscript] = useState("")
  const [isListening, setIsListening] = useState(false)
  const [isSupported, setIsSupported] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [audioLevel, setAudioLevel] = useState(0)

  const transcriptRef = useRef("")
  const interimRef = useRef("")
  const isListeningRef = useRef(false)
  const recognitionRef = useRef<SpeechRecognition | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const audioStreamRef = useRef<MediaStream | null>(null)
  const animationFrameRef = useRef<number | null>(null)
  const cleanupRef = useRef(false)
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const emptyRoundsRef = useRef(0)

  const clearSilenceTimer = useCallback(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current)
      silenceTimerRef.current = null
    }
  }, [])

  const startSilenceTimer = useCallback(() => {
    clearSilenceTimer()
    silenceTimerRef.current = setTimeout(() => {
      if (transcriptRef.current.trim().length >= minTextLength) {
        onSilenceTimeout?.(transcriptRef.current.trim())
      } else if (!cleanupRef.current) {
        startSilenceTimer()
      }
    }, silenceMs)
  }, [silenceMs, minTextLength, onSilenceTimeout, clearSilenceTimer])

  const clearEmptyRounds = useCallback(() => {
    emptyRoundsRef.current = 0
  }, [])

  const incrementEmptyRounds = useCallback(() => {
    emptyRoundsRef.current += 1
  }, [])

  const createRecognition = useCallback((): SpeechRecognition | null => {
    const win = window as WindowWithSpeechRecognition
    const SpeechRecognition = win.SpeechRecognition || win.webkitSpeechRecognition
    if (!SpeechRecognition) return null
    const recognition = new SpeechRecognition()
    recognition.continuous = false
    recognition.interimResults = true
    recognition.lang = "en-US"
    recognition.maxAlternatives = 1
    const SpeechGrammarList = win.SpeechGrammarList || win.webkitSpeechGrammarList
    if (SpeechGrammarList) {
      const grammar = new SpeechGrammarList()
      grammar.addFromString('#JSGF V1.0; grammar punctuation; public <punc> = . | ? | ! | , | ; | : ;', 1)
      recognition.grammars = grammar
    }
    return recognition
  }, [])

  const updateAudioLevel = useCallback(() => {
    if (!analyserRef.current || cleanupRef.current) return
    const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount)
    analyserRef.current.getByteFrequencyData(dataArray)
    const sum = dataArray.reduce((a, b) => a + b, 0)
    const average = sum / dataArray.length
    setAudioLevel(Math.min(average / 128, 1))
    if (!cleanupRef.current) animationFrameRef.current = requestAnimationFrame(updateAudioLevel)
  }, [])

  const startListening = useCallback(async () => {
    if (isListeningRef.current || !isSupported) return
    setError(null)
    try {
      transcriptRef.current = ""
      interimRef.current = ""
      setTranscript("")
      setInterimTranscript("")
      emptyRoundsRef.current = 0
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current)
        silenceTimerRef.current = null
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
      })
      audioStreamRef.current = stream
      const audioContext = new AudioContext()
      audioContextRef.current = audioContext
      const source = audioContext.createMediaStreamSource(stream)
      const analyser = audioContext.createAnalyser()
      analyser.fftSize = 256
      analyser.smoothingTimeConstant = 0.8
      source.connect(analyser)
      analyserRef.current = analyser

      const win = window as WindowWithSpeechRecognition
      const SpeechRecognition = win.SpeechRecognition || win.webkitSpeechRecognition
      if (!SpeechRecognition) throw new Error("Speech recognition not supported")
      const recognition = new SpeechRecognition()
      recognition.continuous = false
      recognition.interimResults = true
      recognition.lang = "en-US"
      recognition.maxAlternatives = 1
      const SpeechGrammarList = win.SpeechGrammarList || win.webkitSpeechGrammarList
      if (SpeechGrammarList) {
        const grammar = new SpeechGrammarList()
        grammar.addFromString('#JSGF V1.0; grammar punctuation; public <punc> = . | ? | ! | , | ; | : ;', 1)
        recognition.grammars = grammar
      }

      updateAudioLevel()

      recognition.onstart = () => {
        setIsListening(true)
        isListeningRef.current = true
        setError(null)
      }
      recognition.onend = () => {
        setIsListening(false)
        isListeningRef.current = false
        const hadText = transcriptRef.current.trim().length > 0
        const finalText = transcriptRef.current.trim()
        if (audioStreamRef.current) {
          audioStreamRef.current.getTracks().forEach(t => t.stop())
          audioStreamRef.current = null
        }
        if (audioContextRef.current) {
          audioContextRef.current.close()
          audioContextRef.current = null
        }
        if (animationFrameRef.current) {
          cancelAnimationFrame(animationFrameRef.current)
          animationFrameRef.current = null
        }
        setAudioLevel(0)
        if (silenceTimerRef.current) {
          clearTimeout(silenceTimerRef.current)
          silenceTimerRef.current = null
        }
        onRecognitionEnded?.(finalText, hadText)
      }
      recognition.onresult = (event: SpeechRecognitionEvent) => {
        let interim = ""
        let final = ""
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i]
          const alternative = result[0]
          if (result.isFinal) final += alternative.transcript
          else interim += alternative.transcript
        }
        interimRef.current = interim
        setInterimTranscript(interim)
        if (final) {
          const newTranscript = transcriptRef.current + (transcriptRef.current ? " " : "") + final
          transcriptRef.current = newTranscript
          setTranscript(newTranscript)
        }
      }
      recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
        console.error("Speech recognition error:", event.error)
        setIsListening(false)
        isListeningRef.current = false
        if (silenceTimerRef.current) {
          clearTimeout(silenceTimerRef.current)
          silenceTimerRef.current = null
        }
        const messages: Record<string, string> = {
          'not-allowed': 'Microphone permission was denied. Please allow microphone access in browser settings (click 🔒 lock icon in address bar).',
          'service-not-allowed': 'Speech recognition service is not available in this browser.',
          'no-speech': 'No speech was detected. Please try speaking closer to the microphone.',
          'audio-capture': 'No microphone found or microphone access failed. Please check your microphone.',
          'network': 'Network error occurred during speech recognition. Please check your connection.',
          'aborted': 'Voice input was cancelled.',
          'language-not-supported': 'The selected language is not supported for speech recognition.'
        }
        const errorMessage = messages[event.error] || `Speech recognition failed: ${event.error}`
        setError(errorMessage)
        if (event.error === 'no-speech') {
          onNoSpeech?.()
        }
      }
      recognition.onnomatch = () => {
        setError("No speech matched. Please try again.")
      }
      recognitionRef.current = recognition
      recognition.start()
    } catch (err) {
      console.error("Failed to start recognition:", err)
      let errorMessage = "Failed to start voice recognition."
      if (err instanceof Error) {
        if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
          errorMessage = "Microphone permission denied. Please allow microphone access in browser settings (click 🔒 lock icon in address bar)."
        } else if (err.name === "NotFoundError") {
          errorMessage = "No microphone found. Please connect a microphone and try again."
        } else if (err.name === "NotReadableError") {
          errorMessage = "Microphone is in use by another application."
        } else if (err.name === "SecurityError") {
          errorMessage = "Security error: This page must be served over HTTPS (or localhost) for microphone access."
        }
      }
      setError(errorMessage)
    }
  }, [isSupported, updateAudioLevel, onRecognitionEnded, onNoSpeech])

  const stopListening = useCallback(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current)
      silenceTimerRef.current = null
    }
    if (recognitionRef.current) {
      if (isListeningRef.current) recognitionRef.current.stop()
      else recognitionRef.current.abort()
      recognitionRef.current = null
    }
    if (audioStreamRef.current) {
      audioStreamRef.current.getTracks().forEach(t => t.stop())
      audioStreamRef.current = null
    }
    if (audioContextRef.current) {
      audioContextRef.current.close()
      audioContextRef.current = null
    }
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current)
      animationFrameRef.current = null
    }
    setAudioLevel(0)
    setIsListening(false)
    isListeningRef.current = false
  }, [])

  const resetTranscript = useCallback(() => {
    transcriptRef.current = ""
    interimRef.current = ""
    setTranscript("")
    setInterimTranscript("")
    emptyRoundsRef.current = 0
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current)
      silenceTimerRef.current = null
    }
  }, [])

  const retryListening = useCallback(() => {
    setError(null)
    stopListening()
    setTimeout(() => startListening(), 100)
  }, [startListening, stopListening])

  useEffect(() => {
    const win = window as WindowWithSpeechRecognition
    const SpeechRecognition = win.SpeechRecognition || win.webkitSpeechRecognition
    setIsSupported(!!SpeechRecognition)
  }, [])

  useEffect(() => () => {
    cleanupRef.current = true
    if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current)
    if (audioContextRef.current) audioContextRef.current.close()
    if (audioStreamRef.current) audioStreamRef.current.getTracks().forEach(t => t.stop())
    if (recognitionRef.current) {
      try { recognitionRef.current.stop() } catch {}
    }
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current)
  }, [])

  return {
    transcript,
    interimTranscript,
    isListening,
    isSupported,
    error,
    audioLevel,
    startListening,
    stopListening,
    resetTranscript,
    retryListening
  }
}