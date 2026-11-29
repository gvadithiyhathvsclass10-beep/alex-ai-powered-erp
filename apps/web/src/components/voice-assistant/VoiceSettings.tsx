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
  silenceMs: number
  setSilenceMs: (ms: number) => void
  maxEmptyRounds: number
  setMaxEmptyRounds: (rounds: number) => void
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
  setVoiceVolume,
  silenceMs,
  setSilenceMs,
  maxEmptyRounds,
  setMaxEmptyRounds,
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
            <X className="h-5 w-5" />
          </Button>
        </div>

        <div className="space-y-5">
          {/* Voice Selection */}
          <div>
            <Label className="flex items-center gap-2 text-sm font-medium">
              <Mic2 className="h-4 w-4 text-muted-foreground" />
              Voice Selection
            </Label>
            <Select
              value={selectedVoice?.name || ""}
              onValueChange={(value) => {
                const voice = voices.find(v => v.name === value)
                if (voice) setSelectedVoice(voice)
              }}
            >
              <SelectTrigger className="mt-2">
                <SelectValue placeholder="Select voice (auto)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">Select voice (auto)</SelectItem>
                {voices.map((voice) => (
                  <SelectItem key={voice.name} value={voice.name}>
                    {voice.name} <span className="text-xs text-muted-foreground">({voice.lang})</span>{voice.default && " ✓"}
                  </SelectItem>
                ))}
                {voices.length === 0 && <SelectItem value="" disabled>No voices available</SelectItem>}
              </SelectContent>
            </Select>
          </div>

          <Separator />

          {/* Recognition Language */}
          <div>
            <Label className="flex items-center gap-2 text-sm font-medium">
              <Globe className="h-4 w-4 text-muted-foreground" />
              Recognition Language
            </Label>
            <Select
              value={recognitionLanguage}
              onValueChange={setRecognitionLanguage}
            >
              <SelectTrigger className="mt-2">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {languages.map((lang) => (
                  <SelectItem key={lang.code} value={lang.code}>
                    {lang.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Separator />

          {/* Speech Rate */}
          <div>
            <Label className="flex items-center gap-2 text-sm font-medium">
              <SlidersHorizontal className="h-4 w-4 text-muted-foreground" />
              Speech Rate: {speechRate.toFixed(1)}x
            </Label>
            <input
              type="range"
              value={speechRate}
              onChange={(e) => setSpeechRate(parseFloat(e.target.value))}
              min={0.5}
              max={2}
              step={0.1}
              className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer mt-2"
            />
          </div>

          <Separator />

          {/* Speech Pitch */}
          <div>
            <Label className="flex items-center gap-2 text-sm font-medium">
              <SlidersHorizontal className="h-4 w-4 text-muted-foreground" />
              Speech Pitch: {speechPitch.toFixed(1)}x
            </Label>
            <input
              type="range"
              value={speechPitch}
              onChange={(e) => setSpeechPitch(parseFloat(e.target.value))}
              min={0.5}
              max={2}
              step={0.1}
              className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer mt-2"
            />
          </div>

          <Separator />

          {/* Voice Volume */}
          <div>
            <Label className="flex items-center gap-2 text-sm font-medium">
              <Volume2 className="h-4 w-4 text-muted-foreground" />
              Voice Volume: {Math.round(voiceVolume * 100)}%
            </Label>
            <input
              type="range"
              value={voiceVolume}
              onChange={(e) => setVoiceVolume(parseFloat(e.target.value))}
              min={0}
              max={1}
              step={0.1}
              className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer mt-2"
            />
          </div>

          <Separator />

          {/* Hands-free Settings */}
          <div>
            <Label className="flex items-center gap-2 text-sm font-medium">
              <SlidersHorizontal className="h-4 w-4 text-muted-foreground" />
              Silence Timeout: {silenceMs}ms
            </Label>
            <input
              type="range"
              value={silenceMs}
              onChange={(e) => setSilenceMs(parseInt(e.target.value, 10))}
              min={500}
              max={5000}
              step={100}
              className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer mt-2"
            />
            <p className="text-xs text-muted-foreground mt-1">Time to wait after speech stops before auto-sending</p>
          </div>

          <Separator />

          <div>
            <Label className="flex items-center gap-2 text-sm font-medium">
              <SlidersHorizontal className="h-4 w-4 text-muted-foreground" />
              Max Empty Rounds: {maxEmptyRounds}
            </Label>
            <input
              type="range"
              value={maxEmptyRounds}
              onChange={(e) => setMaxEmptyRounds(parseInt(e.target.value, 10))}
              min={1}
              max={5}
              step={1}
              className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer mt-2"
            />
            <p className="text-xs text-muted-foreground mt-1">Number of no-speech detections before pausing session</p>
          </div>

          <Separator />

          {/* Toggles */}
          <div className="space-y-3 pt-2">
            <Label className="flex items-center gap-3 cursor-pointer">
              <Switch
                checked={speakReplies}
                onCheckedChange={setSpeakReplies}
                aria-label="Speak replies automatically"
              />
              <span className="text-sm">Speak replies automatically</span>
            </Label>

            <Label className="flex items-center gap-3 cursor-pointer">
              <Switch
                checked={handsFree}
                onCheckedChange={setHandsFree}
                aria-label="Hands-free mode"
              />
              <span className="text-sm">Hands-free mode (auto-listen after reply)</span>
            </Label>
          </div>

          <Separator />

          <Button variant="outline" className="w-full" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  )
}