"use client"

import * as React from "react"

const BLOBS = [
  { color: "var(--neon-blue)",   size: 560, top: "-10%",  left: "-8%",  baseOpacity: 0.26, anim: "lw-drift-a" },
  { color: "var(--neon-purple)", size: 520, top: "5%",    left: "60%",  baseOpacity: 0.24, anim: "lw-drift-b" },
  { color: "var(--neon-pink)",   size: 480, top: "55%",   left: "70%",  baseOpacity: 0.22, anim: "lw-drift-c" },
  { color: "var(--neon-green)",  size: 420, top: "60%",   left: "5%",   baseOpacity: 0.18, anim: "lw-drift-d" },
  { color: "var(--neon-blue)",   size: 400, top: "25%",   left: "35%",  baseOpacity: 0.16, anim: "lw-drift-e" },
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
      } as React.CSSProperties}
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
            opacity: `calc(${b.baseOpacity} * var(--wp-opacity))`,
            filter: "blur(90px)",
            animation: `${b.anim} calc(20s / var(--wp-speed)) ease-in-out infinite`,
            willChange: "transform",
          } as React.CSSProperties}
        />
      ))}
    </div>
  )
}