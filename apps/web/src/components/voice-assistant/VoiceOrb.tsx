"use client"

import { useEffect, useRef } from "react"
import { cn } from "@/lib/utils"

interface VoiceOrbProps {
  state: "idle" | "listening" | "thinking" | "speaking" | "error"
  audioLevel: number
  onClick: () => void
}

export function VoiceOrb({ state, audioLevel, onClick }: VoiceOrbProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animationRef = useRef<number | null>(null)
  const prefersReducedMotion = typeof window !== "undefined" && 
    window.matchMedia("(prefers-reduced-motion: reduce)").matches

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
      const pulse = prefersReducedMotion ? 0 : Math.sin(frame * 0.05) * 4
      const audioPulse = isListening ? audioLevel * 30 : 0
      const speakingPulse = isSpeaking && !prefersReducedMotion ? Math.sin(frame * 0.15) * 8 : 0
      const thinkingPulse = isThinking && !prefersReducedMotion ? Math.sin(frame * 0.1) * 4 : 0
      const errorPulse = isError && !prefersReducedMotion ? Math.sin(frame * 0.2) * 6 : 0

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

      // State indicator
      ctx.font = `${radius * 0.6}px system-ui`
      ctx.textAlign = "center"
      ctx.textBaseline = "middle"
      ctx.fillStyle = "white"
      
      if (isListening) {
        ctx.fillText("●", centerX, centerY + radius * 0.05)
      } else if (isSpeaking) {
        ctx.fillText("▶", centerX, centerY + radius * 0.05)
      } else if (isThinking) {
        ctx.fillText("◐", centerX, centerY + radius * 0.05)
      } else if (isError) {
        ctx.fillText("✕", centerX, centerY + radius * 0.05)
      } else {
        ctx.fillText("○", centerX, centerY + radius * 0.05)
      }

      frame++
      if (!prefersReducedMotion) {
        animationRef.current = requestAnimationFrame(draw)
      }
    }

    if (!prefersReducedMotion) {
      animationRef.current = requestAnimationFrame(draw)
    }

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current)
      }
    }
  }, [state, audioLevel])

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    onClick()
  }

  return (
    <canvas
      ref={canvasRef}
      width={120}
      height={120}
      className={cn("w-30 h-30 cursor-pointer transition-transform duration-200 hover:scale-105")}
      onClick={handleClick}
      aria-label={state === "listening" ? "Stop listening" : state === "speaking" ? "Stop speaking" : "Start voice input"}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClick() }}}
    />
  )
}