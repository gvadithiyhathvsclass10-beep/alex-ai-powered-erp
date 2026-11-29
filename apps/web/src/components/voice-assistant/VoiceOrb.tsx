"use client"

import { useEffect, useRef } from "react"
import { cn } from "@/lib/utils"
import { Mic, MicOff, Loader2, Volume2, X } from "lucide-react"

interface VoiceOrbProps {
  state: "idle" | "listening" | "thinking" | "speaking" | "error"
  audioLevel: number
  onClick: () => void
  onStop?: () => void
  disabled?: boolean
  error?: string
  isSpeaking?: boolean
}

export function VoiceOrb({ 
  state, 
  audioLevel, 
  onClick, 
  onStop,
  disabled = false,
  error,
  isSpeaking 
}: VoiceOrbProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animationRef = useRef<number | null>(null)

  // Draw audio visualization on canvas
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const dpr = window.devicePixelRatio || 1
    canvas.width = canvas.offsetWidth * dpr
    canvas.height = canvas.offsetHeight * dpr
    ctx.scale(dpr, dpr)

    const centerX = canvas.offsetWidth / 2
    const centerY = canvas.offsetHeight / 2
    const baseRadius = Math.min(canvas.offsetWidth, canvas.offsetHeight) / 2 - 8

    let frame = 0

    const draw = () => {
      if (!ctx) return
      
      ctx.clearRect(0, 0, canvas.width, canvas.height)

      const isListening = state === "listening"
      const isSpeaking = state === "speaking"
      const isThinking = state === "thinking"
      const isError = state === "error"

      // Base pulse animation
      const pulse = Math.sin(frame * 0.05) * 4
      const audioPulse = isListening ? audioLevel * 30 : 0
      const speakingPulse = isSpeaking ? Math.sin(frame * 0.15) * 8 : 0
      const thinkingPulse = isThinking ? Math.sin(frame * 0.1) * 4 : 0
      const errorPulse = isError ? Math.sin(frame * 0.2) * 6 : 0

      let radius = baseRadius + pulse

      if (isListening) radius += audioPulse
      else if (isSpeaking) radius += speakingPulse
      else if (isThinking) radius += thinkingPulse
      else if (isError) radius += errorPulse

      // Outer glow
      const gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, radius + 20)
      if (isListening) {
        gradient.addColorStop(0, "rgba(34, 197, 94, 0.4)")
        gradient.addColorStop(0.5, "rgba(34, 197, 94, 0.1)")
        gradient.addColorStop(1, "rgba(34, 197, 94, 0)")
      } else if (isSpeaking) {
        gradient.addColorStop(0, "rgba(59, 130, 246, 0.4)")
        gradient.addColorStop(0.5, "rgba(59, 130, 246, 0.1)")
        gradient.addColorStop(1, "rgba(59, 130, 246, 0)")
      } else if (isThinking) {
        gradient.addColorStop(0, "rgba(249, 115, 22, 0.4)")
        gradient.addColorStop(0.5, "rgba(249, 115, 22, 0.1)")
        gradient.addColorStop(1, "rgba(249, 115, 22, 0)")
      } else if (isError) {
        gradient.addColorStop(0, "rgba(239, 68, 68, 0.4)")
        gradient.addColorStop(0.5, "rgba(239, 68, 68, 0.1)")
        gradient.addColorStop(1, "rgba(239, 68, 68, 0)")
      } else {
        gradient.addColorStop(0, "rgba(99, 102, 241, 0.3)")
        gradient.addColorStop(0.5, "rgba(99, 102, 241, 0.05)")
        gradient.addColorStop(1, "rgba(99, 102, 241, 0)")
      }

      ctx.beginPath()
      ctx.arc(centerX, centerY, radius + 20, 0, Math.PI * 2)
      ctx.fillStyle = gradient
      ctx.fill()

      // Main orb
      const orbGradient = ctx.createRadialGradient(
        centerX - radius * 0.3, centerY - radius * 0.3, 0,
        centerX, centerY, radius
      )
      
      if (isListening) {
        orbGradient.addColorStop(0, "#4ade80")
        orbGradient.addColorStop(1, "#16a34a")
      } else if (isSpeaking) {
        orbGradient.addColorStop(0, "#60a5fa")
        orbGradient.addColorStop(1, "#2563eb")
      } else if (isThinking) {
        orbGradient.addColorStop(0, "#fb923c")
        orbGradient.addColorStop(1, "#ea580c")
      } else if (isError) {
        orbGradient.addColorStop(0, "#f87171")
        orbGradient.addColorStop(1, "#dc2626")
      } else {
        orbGradient.addColorStop(0, "#818cf8")
        orbGradient.addColorStop(1, "#4f46e5")
      }

      ctx.beginPath()
      ctx.arc(centerX, centerY, radius, 0, Math.PI * 2)
      ctx.fillStyle = orbGradient
      ctx.fill()

      // Inner highlight
      const highlightGradient = ctx.createRadialGradient(
        centerX - radius * 0.4, centerY - radius * 0.4, 0,
        centerX - radius * 0.4, centerY - radius * 0.4, radius * 0.5
      )
      highlightGradient.addColorStop(0, "rgba(255, 255, 255, 0.3)")
      highlightGradient.addColorStop(1, "rgba(255, 255, 255, 0)")
      
      ctx.beginPath()
      ctx.arc(centerX - radius * 0.4, centerY - radius * 0.4, radius * 0.5, 0, Math.PI * 2)
      ctx.fillStyle = highlightGradient
      ctx.fill()

      // State indicator icons
      ctx.font = `${radius * 0.7}px system-ui`
      ctx.textAlign = "center"
      ctx.textBaseline = "middle"
      ctx.fillStyle = "white"
      
      if (isListening) {
        ctx.fillText("🎤", centerX, centerY + radius * 0.1)
      } else if (isSpeaking) {
        ctx.fillText("🔊", centerX, centerY + radius * 0.1)
      } else if (isThinking) {
        ctx.fillText("⟳", centerX, centerY + radius * 0.1)
      } else if (isError) {
        ctx.fillText("✕", centerX, centerY + radius * 0.1)
      } else {
        ctx.fillText("🎙️", centerX, centerY + radius * 0.1)
      }

      frame++
      animationRef.current = requestAnimationFrame(draw)
    }

    animationRef.current = requestAnimationFrame(draw)

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current)
      }
    }
  }, [state, audioLevel])

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (!disabled) onClick()
  }

  const handleStopClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    e.preventDefault()
    onStop?.()
  }

  return (
    <div className="relative flex flex-col items-center justify-center">
      <div className="relative group">
        <canvas
          ref={canvasRef}
          width={140}
          height={140}
          className={cn("w-36 h-36 transition-transform duration-200 hover:scale-105", disabled && "cursor-not-allowed")}
          onClick={handleClick}
          aria-label={state === "listening" ? "Stop listening" : state === "speaking" ? "Stop speaking" : "Start voice input"}
          aria-disabled={disabled}
        />
        
        {/* Status badge */}
        <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-background/90 backdrop-blur border border-border/50 text-foreground/70 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          {state === "listening" && <span className="flex items-center gap-1 text-green-600"><span className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse" /> Listening</span>}
          {state === "thinking" && <span className="flex items-center gap-1 text-orange-600"><span className="h-3 w-3 animate-spin border-2 border-orange-500 border-t-transparent rounded-full" /> Thinking</span>}
          {state === "speaking" && <span className="flex items-center gap-1 text-blue-600">🔊 Speaking</span>}
          {state === "error" && <span className="flex items-center gap-1 text-red-600">Error</span>}
          {state === "idle" && <span className="text-muted-foreground">Tap to speak</span>}
        </div>

        {/* Error banner */}
        {error && (
          <div className="absolute bottom-[-60px] left-1/2 -translate-x-1/2 w-64 p-2 rounded-lg bg-red-500/10 border border-red-500/30 text-red-600 text-xs text-center animate-in slide-in-from-top-2 duration-200">
            <div className="flex items-center justify-center gap-1">
              <span>⚠️</span>
              <span>{error}</span>
            </div>
          </div>
        )}

        {/* Stop button when speaking */}
        {(state === "speaking" || state === "thinking") && !disabled && (
          <button
            onClick={handleStopClick}
            className="absolute bottom-[-50px] left-1/2 -translate-x-1/2 p-2 rounded-full bg-red-500/10 border border-red-500/30 text-red-600 hover:bg-red-500/20 transition-colors"
            aria-label="Stop"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
      
      {/* Status chip */}
      <div className="mt-4 flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-background/80 backdrop-blur border border-border/50 text-foreground/70">
        <span className={cn(
          "h-2 w-2 rounded-full",
          state === "listening" && "bg-green-500 animate-pulse",
          state === "speaking" && "bg-blue-500 animate-pulse",
          state === "thinking" && "bg-orange-500 animate-pulse",
          state === "error" && "bg-red-500",
          state === "idle" && "bg-muted-foreground/50"
        )} />
        <span className="capitalize">{state}</span>
        {state === "listening" && (
          <span className="text-xs text-muted-foreground font-mono">
            {Math.round(audioLevel * 100)}%
          </span>
        )}
      </div>
    </div>
  )
}