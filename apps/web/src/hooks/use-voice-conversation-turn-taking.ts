"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { createTurnMachine, TurnConfig, TurnState } from "@/lib/voice/turn-taking"
import { splitIntoSentences, stripMarkdownForSpeech } from "@/lib/voice/speech-helpers"

interface UseVoiceConversationTurnTakingOptions {
  silenceMs: number;
  maxEmptyRounds: number;
  speakReplies: boolean;
  handsFree: boolean;
  onSendText: (text: string) => Promise<void>;
  onStop: () => void;
  onError: (message: string) => void;
  settings: {
    selectedVoice: string | null;
    speechRate: number;
    speechPitch: number;
    voiceVolume: number;
  };
  voices: SpeechSynthesisVoice[];
  isListening: boolean;
  stopListening: () => void;
  startListening: () => Promise<void>;
  resetTranscript: () => void;
  cancel: () => void;
  speak: (text: string, options?: {
    voice?: SpeechSynthesisVoice | null;
    rate?: number;
    pitch?: number;
    volume?: number;
    onEnd?: () => void;
    onError?: (error: string) => void;
  }) => void;
}

export function useVoiceConversationTurnTaking(options: UseVoiceConversationTurnTakingOptions) {
  const {
    silenceMs,
    maxEmptyRounds,
    speakReplies,
    handsFree,
    onSendText,
    onStop,
    onError,
    settings,
    voices,
    isListening,
    stopListening,
    startListening,
    resetTranscript,
    cancel,
    speak,
  } = options;

  const [turnState, setTurnState] = useState<TurnState>({ status: 'IDLE' })
  const machineRef = useRef<ReturnType<typeof createTurnMachine> | null>(null)
  const speakQueueRef = useRef<string[]>([])
  const isSpeakingQueueRef = useRef(false)
  const isProcessingRef = useRef(false)

  // Process the speak queue - defined first to avoid hoisting issues
  const processSpeakQueue = useCallback(async () => {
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
    isSpeakingQueueRef.current = false
    
    // When speech finishes, notify the machine
    if (machineRef.current) {
      machineRef.current.dispatch({ type: 'SPEECH_FINISHED' })
    }
  }, [speak, settings, voices])

  // Initialize the turn-taking machine
  useEffect(() => {
    const config: TurnConfig = {
      silenceMs,
      maxEmptyRounds,
      onStartListening: () => {
        startListening().catch(err => {
          console.error('[TurnTaking] Failed to start listening:', err)
        })
      },
      onStopListening: () => {
        stopListening()
      },
      onSendText: async (text: string) => {
        isProcessingRef.current = true
        try {
          await onSendText(text)
        } finally {
          isProcessingRef.current = false
        }
      },
      onStartSpeaking: (text: string) => {
        // Speech will be handled by the speak queue
        const cleanText = stripMarkdownForSpeech(text)
        const sentences = splitIntoSentences(cleanText)
        if (sentences.length > 0) {
          speakQueueRef.current = sentences
          isSpeakingQueueRef.current = true
          processSpeakQueue()
        }
      },
      onStopSpeaking: () => {
        cancel()
        isSpeakingQueueRef.current = false
        speakQueueRef.current = []
      },
      onError: (message: string) => {
        onError(message)
      },
      onStateChange: (newState: TurnState) => {
        setTurnState(newState)
      },
    }

    const machine = createTurnMachine(config)
    machineRef.current = machine

    return () => {
      machine.stopConversation()
    }
  }, [silenceMs, maxEmptyRounds, speakReplies, handsFree, onSendText, onStop, onError, settings, voices, startListening, stopListening, cancel, processSpeakQueue])

  // Handle speech recognition events
  const handleSpeechResult = useCallback((isFinal: boolean, text: string) => {
    if (!machineRef.current) return
    machineRef.current.dispatch({ type: 'SPEECH_RESULT', isFinal, text })
  }, [])

  const handleRecognitionEnded = useCallback((hadText: boolean) => {
    if (!machineRef.current) return
    machineRef.current.dispatch({ type: 'RECOGNITION_ENDED', hadText })
  }, [])

  const handleNoSpeech = useCallback(() => {
    if (!machineRef.current) return
    machineRef.current.dispatch({ type: 'NO_SPEECH' })
  }, [])

  const handleReplyReady = useCallback((text: string) => {
    if (!machineRef.current) return
    machineRef.current.dispatch({ type: 'REPLY_READY', text })
  }, [])

  // Public API
  const startConversation = useCallback(() => {
    machineRef.current?.startConversation()
  }, [])

  const stopConversation = useCallback(() => {
    machineRef.current?.stopConversation()
  }, [])

  const bargeIn = useCallback(() => {
    machineRef.current?.bargeIn()
  }, [])

  // Expose state for UI
  const isActive = turnState.status !== 'IDLE' && turnState.status !== 'ERROR' && turnState.status !== 'PAUSED'
  const isListeningState = turnState.status === 'LISTENING'
  const isSendingState = turnState.status === 'SENDING'
  const isThinkingState = turnState.status === 'THINKING'
  const isSpeakingState = turnState.status === 'SPEAKING'
  const isErrorState = turnState.status === 'ERROR'
  const isPausedState = turnState.status === 'PAUSED'

  // Computed voice state for UI
  const voiceState = (isListeningState ? "listening" : 
    isSendingState || isThinkingState ? "thinking" : 
    isSpeakingState ? "speaking" : 
    isErrorState ? "error" : "idle") as "idle" | "listening" | "thinking" | "speaking" | "error"

  return {
    // Machine state
    turnState,
    voiceState,
    isActive,
    isListeningState,
    isSendingState,
    isThinkingState,
    isSpeakingState,
    isErrorState,
    isPausedState,
    
    // Speech recognition handlers
    handleSpeechResult,
    handleRecognitionEnded,
    handleNoSpeech,
    handleReplyReady,
    
    // Controls
    startConversation,
    stopConversation,
    bargeIn,
  }
}