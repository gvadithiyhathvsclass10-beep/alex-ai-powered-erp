"use client"

import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import { X, Volume2, Mic2, Globe, SlidersHorizontal } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Separator } from "@/components/ui/separator"

interface VoiceSettingsProps {
  isOpen: boolean
  onClose: () => void
  selectedVoice: SpeechSynthesisVoice | null
  setSelectedVoice: (voice: SpeechSynthesisVoice | null) => void
  voices: SpeechSynthesisVoice[]
  speakReplies: boolean
  setSpeakReplies: (enabled: boolean) => void
  handsFree: boolean
  setHandsFree: (enabled: boolean) => void
  recognitionLanguage: string
  setRecognitionLanguage: (lang: string) => void
  speechRate: number
  setSpeechRate: (rate: number) => void
  speechPitch: number
  setSpeechPitch: (pitch: number) => void
  voiceVolume: number
  setVoiceVolume: (volume: number) => void
}

export function VoiceSettings({
  isOpen,
  onClose,
  selectedVoice,
  setSelectedVoice,
  voices,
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
  setVoiceVolume
}: VoiceSettingsProps) {
  const [isMounted, setIsMounted] = useState(false)

  useEffect(() => {
    if (isOpen) setIsMounted(true)
    return () => setIsMounted(false)
  }, [isOpen])

  if (!isMounted) return null

  const languages = [
    { code: "en-US", name: "English (US)" },
    { code: "en-GB", name: "English (UK)" },
    { code: "es-ES", name: "Spanish (Spain)" },
    { code: "es-MX", name: "Spanish (Mexico)" },
    { code: "fr-FR", name: "French (France)" },
    { code: "fr-CA", name: "French (Canada)" },
    { code: "de-DE", name: "German (Germany)" },
    { code: "it-IT", name: "Italian (Italy)" },
    { code: "pt-BR", name: "Portuguese (Brazil)" },
    { code: "pt-PT", name: "Portuguese (Portugal)" },
    { code: "ja-JP", name: "Japanese" },
    { code: "ko-KR", name: "Korean" },
    { code: "zh-CN", name: "Chinese (Simplified)" },
    { code: "zh-TW", name: "Chinese (Traditional)" },
    { code: "ru-RU", name: "Russian" },
    { code: "ar-SA", name: "Arabic (Saudi Arabia)" },
    { code: "hi-IN", name: "Hindi (India)" },
    { code: "nl-NL", name: "Dutch (Netherlands)" },
    { code: "pl-PL", name: "Polish" },
    { code: "tr-TR", name: "Turkish" },
    { code: "sv-SE", name: "Swedish" },
    { code: "da-DK", name: "Danish" },
    { code: "nb-NO", name: "Norwegian" },
    { code: "fi-FI", name: "Finnish" },
    { code: "cs-CZ", name: "Czech" },
    { code: "hu-HU", name: "Hungarian" },
    { code: "ro-RO", name: "Romanian" },
  ]

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-end">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative w-full max-w-sm bg-background border-l border-border h-full p-4 overflow-y-auto animate-in slide-in-from-right">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold">Voice Settings</h3>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close settings">
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </Button>
        </div>

        <div className="space-y-5">
          {/* Voice Selection */}
          <div>
            <label className="flex items-center gap-2 text-sm font-medium">
              <svg className="h-4 w-4 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h10m-7 4l3 3m0 0l3-3m-3 3V3" />
              </svg>
              Voice Selection
            </label>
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
              {voices.length === 0 && (
                <option value="" disabled>No voices available</option>
              )}
            </select>
          </div>

          <hr className="border-border" />

          {/* Recognition Language */}
          <div>
            <label className="flex items-center gap-2 text-sm font-medium">
              <svg className="h-4 w-4 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9 9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              Recognition Language
            </label>
            <select
              value={recognitionLanguage}
              onChange={(e) => setRecognitionLanguage(e.target.value)}
              className="mt-2 w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            >
              {[
                { code: "en-US", name: "English (US)" },
                { code: "en-GB", name: "English (UK)" },
                { code: "es-ES", name: "Spanish (Spain)" },
                { code: "es-MX", name: "Spanish (Mexico)" },
                { code: "fr-FR", name: "French (France)" },
                { code: "fr-CA", name: "French (Canada)" },
                { code: "de-DE", name: "German (Germany)" },
                { code: "it-IT", name: "Italian (Italy)" },
                { code: "pt-BR", name: "Portuguese (Brazil)" },
                { code: "pt-PT", name: "Portuguese (Portugal)" },
                { code: "ja-JP", name: "Japanese" },
                { code: "ko-KR", name: "Korean" },
                { code: "zh-CN", name: "Chinese (Simplified)" },
                { code: "zh-TW", name: "Chinese (Traditional)" },
                { code: "ru-RU", name: "Russian" },
                { code: "ar-SA", name: "Arabic (Saudi Arabia)" },
                { code: "hi-IN", name: "Hindi (India)" },
                { code: "nl-NL", name: "Dutch (Netherlands)" },
                { code: "pl-PL", name: "Polish" },
                { code: "tr-TR", name: "Turkish" },
                { code: "sv-SE", name: "Swedish" },
                { code: "da-DK", name: "Danish" },
                { code: "nb-NO", name: "Norwegian" },
                { code: "fi-FI", name: "Finnish" },
                { code: "cs-CZ", name: "Czech" },
                { code: "hu-HU", name: "Hungarian" },
                { code: "ro-RO", name: "Romanian" },
              ].map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.name}
                </option>
              ))}
            </select>
          </div>

          <hr className="border-border" />

          {/* Speech Rate */}
          <div>
            <label className="flex items-center gap-2 text-sm font-medium">
              <svg className="h-4 w-4 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 12H5a2 2 0 010-4h14a2 2 0 010 4z" />
              </svg>
              Speech Rate: {speechRate.toFixed(1)}x
            </label>
            <input
              type="range"
              value={speechRate}
              onChange={(e) => setSpeechRate(parseFloat(e.target.value))}
              min={0.5}
              max={2}
              step={0.1}
              className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer"
            />
          </div>

          <hr className="border-border" />

          {/* Speech Pitch */}
          <div>
            <label className="flex items-center gap-2 text-sm font-medium">
              <svg className="h-4 w-4 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 12H5a2 2 0 010-4h14a2 2 0 010 4z" />
              </svg>
              Speech Pitch: {speechPitch.toFixed(1)}x
            </label>
            <input
              type="range"
              value={speechPitch}
              onChange={(e) => setSpeechPitch(parseFloat(e.target.value))}
              min={0.5}
              max={2}
              step={0.1}
              className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer"
            />
          </div>

          <hr className="border-border" />

          {/* Voice Volume */}
          <div>
            <label className="flex items-center gap-2 text-sm font-medium">
              <svg className="h-4 w-4 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5.586l2 2z" />
              </svg>
              Voice Volume: {Math.round(voiceVolume * 100)}%
            </label>
            <input
              type="range"
              value={voiceVolume}
              onChange={(e) => setVoiceVolume(parseFloat(e.target.value))}
              min={0}
              max={1}
              step={0.1}
              className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer"
            />
          </div>

          <hr className="border-border" />

          {/* Toggles */}
          <div className="space-y-3 pt-2">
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

          <Separator />

          <Button
            variant="outline"
            className="w-full"
            onClick={onClose}
          >
            Close
          </Button>
        </div>
      </div>
    </div>
  )
}