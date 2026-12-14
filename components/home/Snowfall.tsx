'use client'

import { useEffect, useRef } from 'react'

type Flake = { x: number; y: number; r: number; vy: number; vx: number; alpha: number }

export function Snowfall({ density = 1 }: { density?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const context = canvas.getContext('2d')
    if (!context) return

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)

    let width = 0
    let height = 0
    let flakes: Flake[] = []
    let frame = 0

    function makeFlake(): Flake {
      return {
        x: Math.random() * width,
        y: Math.random() * height - height,
        r: 0.6 + Math.random() * 1.8,
        vy: 18 + Math.random() * 42,
        vx: -14 + Math.random() * 28,
        alpha: 0.25 + Math.random() * 0.55,
      }
    }

    function resize() {
      const rect = canvas!.getBoundingClientRect()
      width = rect.width
      height = rect.height
      canvas!.width = Math.floor(width * dpr)
      canvas!.height = Math.floor(height * dpr)
      context!.setTransform(dpr, 0, 0, dpr, 0, 0)

      const target = Math.round((width < 640 ? 40 : 90) * density)
      flakes = Array.from({ length: target }, makeFlake)
    }

    let last = performance.now()

    function tick(now: number) {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now

      context!.clearRect(0, 0, width, height)
      context!.fillStyle = '#dbe6f0'

      for (const flake of flakes) {
        flake.y += flake.vy * dt
        flake.x += flake.vx * dt

        if (flake.y - flake.r > height) Object.assign(flake, makeFlake(), { y: -flake.r })
        if (flake.x < -flake.r) flake.x = width + flake.r
        if (flake.x > width + flake.r) flake.x = -flake.r

        context!.globalAlpha = flake.alpha
        context!.beginPath()
        context!.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2)
        context!.fill()
      }

      context!.globalAlpha = 1
      frame = window.requestAnimationFrame(tick)
    }

    resize()
    frame = window.requestAnimationFrame(tick)
    window.addEventListener('resize', resize)

    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
    }
  }, [density])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="pointer-events-none absolute inset-0 -z-10 h-full w-full"
    />
  )
}
