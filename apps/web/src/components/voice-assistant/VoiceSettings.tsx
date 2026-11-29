"use client"

import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import { X, Volume2, Mic2, Globe, SlidersHorizontal, Play, CheckCircle2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Separator } from "@/components/ui/separator"
import { useSpeechSynthesis } from "@/hooks/use-speech-synthesis"
import { useVoiceConversation } from "@/hooks/use-voice-conversation"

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
  conversationMode: boolean
  setConversationMode: (enabled: boolean) => void
  silenceMs: number
  setSilenceMs: (ms: number) => void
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
  conversationMode,
  setConversationMode,
  silenceMs,
  setSilenceMs,
  recognitionLanguage,
  setRecognitionLanguage,
  speechRate,
  setSpeechRate,
  speechPitch,
  setSpeechPitch,
  voiceVolume,
  setVoiceVolume,
}: VoiceSettingsProps) {
  const [isMounted, setIsMounted] = useState(false)
  const [isTestingVoice, setIsTestingVoice] = useState(false)
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null)

  const { speak, cancel, isSupported } = useSpeechSynthesis()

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

  const silenceOptions = [
    { value: 800, label: "Short (0.8s)" },
    { value: 1200, label: "Normal (1.2s)" },
    { value: 1500, label: "Default (1.5s)" },
    { value: 2000, label: "Long (2.0s)" },
    { value: 2500, label: "Extra Long (2.5s)" },
  ]

  const handleTestVoice = async () => {
    if (!isSupported) {
      setTestResult({ ok: false, message: "Speech synthesis not supported in this browser" })
      return
    }

    setIsTestingVoice(true)
    setTestResult(null)

    try {
      const result = await speak("Hello, I'm ALEX, your study mentor.", {
        voice: voices.find(v => v.name === "Test") || undefined,
        rate: 1,
        pitch: 1,
        volume: 1,
      })

      if (result.ok) {
        setTestResult({ ok: true, message: "Test voice played successfully!" })
      } else {
        setTestResult({ ok: false, message: `Test failed: ${result.reason}` })
      }
    } catch (err) {
      setTestResult({ ok: false, message: `Error: ${err instanceof Error ? err.message : 'Unknown error'}` })
    } finally {
      setIsTestingVoice(false)
    }
  }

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
          {/* Conversation Mode Toggle */}
          <div>
            <Label className="flex items-center gap-2 text-sm font-medium">
              <Play className="h-4 w-4 text-muted-foreground" />
              Continuous Conversation Mode
            </Label>
            <p className="text-xs text-muted-foreground mt-1">
              When enabled, tapping the mic once starts a continuous conversation that automatically listens, sends, replies by voice, and listens again until you tap End.
            </p>
            <Label className="flex items-center gap-3 cursor-pointer mt-2">
              <Switch
                checked={conversationMode}
                onCheckedChange={setConversationMode}
                aria-label="Continuous conversation mode"
              />
              <span className="text-sm">Enable continuous hands-free conversation</span>
            </Label>
          </div>

          <Separator />

          {/* Pause Before Replying */}
          <div>
            <Label className="flex items-center gap-2 text-sm font-medium">
              <Play className="h-4 w-4 text-muted-foreground" />
              Pause Before Replying
            </Label>
            <p className="text-xs text-muted-foreground mt-1">
              How long to wait after you stop speaking before sending your message.
            </p>
            <Select
              value={silenceMs.toString()}
              onValueChange={(value) => setSilenceMs(parseInt(value))}
            >
              <SelectTrigger className="mt-2">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {silenceOptions.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value.toString()}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Separator />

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
              <span className="text-sm">Hands-free mode (legacy - use Conversation Mode instead)</span>
            </Label>
          </div>

          <Separator />

          {/* Test Voice Button */}
          <div>
            <Button
              variant="outline"
              className="w-full"
              onClick={handleTestVoice}
              disabled={isTestingVoice || !isSupported}
            >
              {isTestingVoice ? (
                <>
                  <CheckCircle2 className="h-4 w-4 mr-2 animate-spin" />
                  Testing...
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 mr-2" />
                  Test Voice
                </>
              )}
            </Button>
            {testResult && (
              <p className={`text-xs mt-2 ${testResult.ok ? 'text-green-600' : 'text-red-600'}`}>
                {testResult.message}
              </p>
            )}
            {!isSupported && (
              <p className="text-xs text-red-600 mt-2">
                Speech synthesis not supported in this browser
              </p>
            )}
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