"use client"

import { useEffect, useRef, useState } from "react"

interface BlobConfig {
  width: number
  height: number
  left?: number
  right?: number
  top?: number
  bottom?: number
  background: string
  opacity: number
  blur: number
  animation: string
  delay?: number
}

const blobConfigs: BlobConfig[] = [
  { width: 500, height: 500, left: -160, top: -140, background: "var(--neon-blue)", opacity: 0.18, blur: 90, animation: "drift-1", delay: 0 },
  { width: 480, height: 480, right: -140, top: 60, background: "var(--neon-purple)", opacity: 0.16, blur: 90, animation: "drift-2", delay: 2000 },
  { width: 420, height: 420, left: 0.3, bottom: -220, background: "var(--neon-pink)", opacity: 0.14, blur: 90, animation: "drift-3", delay: 4000 },
  { width: 500, height: 500, right: -200, bottom: -180, background: "var(--neon-blue)", opacity: 0.12, blur: 90, animation: "drift-4", delay: 6000 },
  { width: 480, height: 480, left: 0.2, bottom: -180, background: "var(--neon-green)", opacity: 0.14, blur: 90, animation: "drift-3", delay: 8000 },
]

export function LiveWallpaper() {
  const [reducedMotion, setReducedMotion] = useState(false)
  const [isTouch, setIsTouch] = useState(false)
  const [parallaxOffset, setParallaxOffset] = useState({ x: 0, y: 0 })
  const targetOffset = useRef<{ x: number; y: number }>({ x: 0, y: 0 })
  const rafRef = useRef<number | null>(null)
  const [scale, setScale] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [isPanning, setIsPanning] = useState(false)
  const panStart = useRef({ x: 0, y: 0 })

  useEffect(() => {
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)")
    setReducedMotion(motionQuery.matches)
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches)
    motionQuery.addEventListener?.("change", handler)
    return () => motionQuery.removeEventListener?.("change", handler)
  }, [])

  useEffect(() => {
    const touchQuery = window.matchMedia("(pointer: coarse)")
    setIsTouch(touchQuery.matches)
    const handler = (e: MediaQueryListEvent) => setIsTouch(e.matches)
    touchQuery.addEventListener?.("change", handler)
    return () => touchQuery.removeEventListener?.("change", handler)
  }, [])

  const handleMouseMove = (e: MouseEvent) => {
    const centerX = window.innerWidth / 2
    const centerY = window.innerHeight / 2
    const deltaX = (e.clientX - centerX) / centerX
    const deltaY = (e.clientY - centerY) / centerY
    targetOffset.current = { x: deltaX * 15, y: deltaY * 15 }
  }

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      setIsPanning(true)
      panStart.current = { x: e.touches[0].clientX - offset.x, y: e.touches[0].clientY - offset.y }
    } else if (e.touches.length === 2) {
      setIsPanning(false)
      const touch1 = e.touches[0]
      const touch2 = e.touches[1]
      const dx = touch1.clientX - touch2.clientX
      const dy = touch1.clientY - touch2.clientY
      const distance = Math.sqrt(dx * dx + dy * dy)
      ;(window as any).__initialPinchDistance = distance
      ;(window as any).__initialScale = scale
    }
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 1 && isPanning) {
      e.preventDefault()
      setOffset({ x: e.touches[0].clientX - panStart.current.x, y: e.touches[0].clientY - panStart.current.y })
    } else if (e.touches.length === 2) {
      e.preventDefault()
      const touch1 = e.touches[0]
      const touch2 = e.touches[1]
      const dx = touch1.clientX - touch2.clientX
      const dy = touch1.clientY - touch2.clientY
      const distance = Math.sqrt(dx * dx + dy * dy)
      const initialDistance = (window as any).__initialPinchDistance
      const initialScale = (window as any).__initialScale
      if (initialDistance && initialScale) {
        const newScale = Math.max(0.3, Math.min(3, initialScale * (distance / initialDistance)))
        setScale(newScale)
      }
    }
  }

  const handleTouchEnd = () => {
    setIsPanning(false)
    delete (window as any).__initialPinchDistance
    delete (window as any).__initialScale
  }

  const animate = () => {
    setParallaxOffset((prev) => ({
      x: prev.x + (targetOffset.current.x - prev.x) * 0.05,
      y: prev.y + (targetOffset.current.y - prev.y) * 0.05,
    }))
    rafRef.current = requestAnimationFrame(animate)
  }

  useEffect(() => {
    if (reducedMotion || isTouch) return

    const handleMouseMove = (e: MouseEvent) => {
      const centerX = window.innerWidth / 2
      const centerY = window.innerHeight / 2
      const deltaX = (e.clientX - centerX) / centerX
      const deltaY = (e.clientY - centerY) / centerY
      targetOffset.current = { x: deltaX * 15, y: deltaY * 15 }
    }

    const animate = () => {
      setParallaxOffset((prev) => ({
        x: prev.x + (targetOffset.current.x - prev.x) * 0.05,
        y: prev.y + (targetOffset.current.y - prev.y) * 0.05,
      }))
      rafRef.current = requestAnimationFrame(animate)
    }

    window.addEventListener("pointermove", handleMouseMove)
    rafRef.current = requestAnimationFrame(animate)

    return () => {
      window.removeEventListener("pointermove", handleMouseMove)
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [reducedMotion, isTouch])

  if (reducedMotion) {
    return (
      <div className="app-background-blobs" aria-hidden="true" style={{ transform: "translate(" + parallaxOffset.x + "px, " + parallaxOffset.y + "px)" }}>
        {blobConfigs.map((blob, index) => (
          <span
            key={index}
            style={{
              width: blob.width,
              height: blob.height,
              left: blob.left,
              right: blob.right,
              top: blob.top,
              bottom: blob.bottom,
              background: blob.background,
              opacity: blob.opacity,
              filter: "blur(" + blob.blur + "px)",
            } as React.CSSProperties}
          />
        ))}
      </div>
    )
  }

  return (
    <div
      className="app-background-blobs"
      aria-hidden="true"
      style={{ transform: "translate(" + parallaxOffset.x + "px, " + parallaxOffset.y + "px)" }}
    >
      {blobConfigs.map((blob, index) => {
        const animationDuration = 18 + index * 4
        const animationClass = "animate-[" + blob.animation + "_" + animationDuration + "s_ease-in-out_infinite]"
        return (
          <span
            key={index}
            className={animationClass}
            style={{
              width: blob.width,
              height: blob.height,
              left: blob.left,
              right: blob.right,
              top: blob.top,
              bottom: blob.bottom,
              background: blob.background,
              opacity: blob.opacity,
              filter: "blur(" + blob.blur + "px)",
              animationDelay: (blob.delay ?? 0) + "ms",
            } as React.CSSProperties}
          />
        )
      })}
    </div>
  )
}