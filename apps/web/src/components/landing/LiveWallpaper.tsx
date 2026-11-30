"use client"

import * as React from "react"

const BLOBS = [
  { color: "var(--neon-blue)",   size: 560, top: "-10%",  left: "-8%",  opacity: 0.26, anim: "lw-drift-a 20s ease-in-out infinite" },
  { color: "var(--neon-purple)", size: 520, top: "5%",    left: "60%",  opacity: 0.24, anim: "lw-drift-b 26s ease-in-out infinite" },
  { color: "var(--neon-pink)",   size: 480, top: "55%",   left: "70%",  opacity: 0.22, anim: "lw-drift-c 23s ease-in-out infinite" },
  { color: "var(--neon-green)",  size: 420, top: "60%",   left: "5%",   opacity: 0.18, anim: "lw-drift-d 28s ease-in-out infinite" },
  { color: "var(--neon-blue)",   size: 400, top: "25%",   left: "35%",  opacity: 0.16, anim: "lw-drift-e 24s ease-in-out infinite" },
]

export function LiveWallpaper() {
  return (
    <div
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 0,
        overflow: "hidden",
        pointerEvents: "none",
      }}
    >
      {BLOBS.map((b, i) => (
        <span
          key={i}
          style={{
            position: "absolute",
            top: b.top,
            left: b.left,
            width: b.size,
            height: b.size,
            borderRadius: "9999px",
            background: b.color,
            opacity: b.opacity,
            filter: "blur(90px)",
            animation: b.anim,
            willChange: "transform",
          }}
        />
      ))}
    </div>
  )
}