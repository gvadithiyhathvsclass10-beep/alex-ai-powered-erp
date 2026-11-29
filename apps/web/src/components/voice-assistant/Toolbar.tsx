"use client"

import { Plus, History, SlidersHorizontal, Volume2, VolumeX, Mic, Square, X } from "lucide-react"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { useVoiceConversation } from "@/hooks/use-voice-conversation"

interface ToolbarProps {
  isProcessing: boolean
  isListening: boolean
  isSpeaking: boolean
  voiceState: "idle" | "listening" | "thinking" | "speaking" | "error"
  onNewChat: () => void
  onHistoryClick: () => void
  onSettingsClick: () => void
  speakReplies: boolean
  onSpeakRepliesToggle: (enabled: boolean) => void
  conversationMode: boolean
  onConversationModeToggle: (enabled: boolean) => void
  onEndConversation: () => void
}

export function Toolbar({
  isProcessing,
  isListening,
  isSpeaking,
  voiceState,
  onNewChat,
  onHistoryClick,
  onSettingsClick,
  speakReplies,
  onSpeakRepliesToggle,
  conversationMode,
  onConversationModeToggle,
  onEndConversation,
}: ToolbarProps) {
  const getStatusText = () => {
    switch (voiceState) {
      case "listening": return "Listening..."
      case "thinking": return "Thinking..."
      case "speaking": return "Speaking..."
      case "error": return "Error"
      default: return "Ready"
    }
  }

  const getStatusColor = () => {
    switch (voiceState) {
      case "listening": return "text-green-600"
      case "thinking": return "text-orange-600"
      case "speaking": return "text-blue-600"
      case "error": return "text-red-600"
      default: return "text-green-600"
    }
  }

  return (
    <TooltipProvider>
      <header className="flex h-12 items-center justify-between border-b border-border/50 px-4 bg-background/80 backdrop-blur sticky top-0 z-10">
        <div className="flex items-center gap-3 min-w-0">
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                onClick={onNewChat}
                disabled={isProcessing}
                className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-primary bg-primary/10 rounded-lg hover:bg-primary/20 transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                aria-label="New chat"
              >
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline">New chat</span>
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom">New chat</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <button
                onClick={onHistoryClick}
                className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-muted-foreground bg-muted/50 rounded-lg hover:bg-muted transition-colors whitespace-nowrap"
                aria-label="History"
              >
                <History className="h-4 w-4" />
                <span className="hidden sm:inline">History</span>
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom">Conversation history</TooltipContent>
          </Tooltip>
        </div>

        <div className="flex items-center gap-2">
          {/* Status indicator */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-muted/50">
            <span className={cn("h-2 w-2 rounded-full", 
              voiceState === "listening" && "bg-green-500 animate-pulse",
              voiceState === "speaking" && "bg-blue-500 animate-pulse",
              voiceState === "thinking" && "bg-orange-500 animate-pulse",
              voiceState === "error" && "bg-red-500",
              voiceState === "idle" && "bg-green-500"
            )} />
            <span className={cn(getStatusColor())}>{voiceState === 'idle' && 'Ready' || voiceState === 'listening' ? 'Listening...' : voiceState === 'thinking' ? 'Thinking...' : voiceState === 'speaking' ? 'Speaking...' : 'Error'}</span>
          </div>

          {/* Conversation mode indicator */}
          {conversationMode && (
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-green-500/20 text-green-600">
                  <span className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
                  <span>Continuous</span>
                </span>
              </TooltipTrigger>
              <TooltipContent side="bottom">Continuous conversation mode</TooltipContent>
            </Tooltip>
          )}

          {/* Speak replies toggle */}
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                onClick={() => onSpeakRepliesToggle(!speakReplies)}
                className={cn(
                  "p-2 rounded-xl transition-colors",
                  speakReplies ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-muted/50"
                )}
                aria-label={speakReplies ? "Disable speak replies" : "Enable speak replies"}
                aria-pressed={speakReplies}
              >
                {speakReplies ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom">{speakReplies ? "Speak replies on" : "Speak replies off"}</TooltipContent>
          </Tooltip>

          {/* Conversation mode toggle */}
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                onClick={() => onConversationModeToggle(!conversationMode)}
                className={cn(
                  "p-2 rounded-xl transition-colors",
                  conversationMode ? "bg-green-500/10 text-green-600 border border-green-500/30" : "bg-muted hover:bg-muted/50"
                )}
                aria-label={conversationMode ? "Disable continuous mode" : "Enable continuous mode"}
                aria-pressed={conversationMode}
              >
                <span className="h-4 w-4">🔄</span>
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom">{conversationMode ? "Continuous mode on" : "Continuous mode off"}</TooltipContent>
          </Tooltip>

          {/* Settings */}
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                onClick={onSettingsClick}
                className="p-2 rounded-xl bg-muted hover:bg-muted/50 transition-colors"
                aria-label="Settings"
              >
                <span className="h-4 w-4">⚙️</span>
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom">Settings</TooltipContent>
          </Tooltip>

          {/* End conversation button (only when active) */}
          {(isListening || isSpeaking) && (
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  onClick={() => onEndConversation()}
                  className="p-2 rounded-xl bg-red-500/10 text-red-600 hover:bg-red-500/20 transition-colors"
                  aria-label="End conversation"
                >
                  <X className="h-4 w-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="bottom">End conversation</TooltipContent>
            </Tooltip>
          )}
        </div>
      </header>
    </TooltipProvider>
  )
}