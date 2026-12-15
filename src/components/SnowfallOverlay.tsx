'use client'

import { useEffect, useRef } from 'react'
import { useFestive } from '@/components/FestiveProvider'

interface Flake {
  x: number
  y: number
  radius: number
  speedY: number
  driftAmp: number
  driftSpeed: number
  phase: number
  opacity: number
  isCrystal: boolean
  rotation: number
  rotationSpeed: number
  tint: 'white' | 'ice' | 'gold'
}

function drawCrystal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  rotation: number,
  color: string
) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(rotation)
  ctx.strokeStyle = color
  ctx.lineWidth = Math.max(1, size * 0.17)
  ctx.lineCap = 'round'

  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3)
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(0, -size)
    // Tiny V-branch near tip
    ctx.moveTo(0, -size * 0.58)
    ctx.lineTo(-size * 0.28, -size * 0.8)
    ctx.moveTo(0, -size * 0.58)
    ctx.lineTo(size * 0.28, -size * 0.8)
    ctx.stroke()
  }
  ctx.restore()
}

export function SnowfallOverlay() {
  const { snowEnabled } = useFestive()
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    if (!snowEnabled) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let width = window.innerWidth
    let height = window.innerHeight
    let dpr = Math.min(window.devicePixelRatio || 1, 2)

    const resize = () => {
      width = window.innerWidth
      height = window.innerHeight
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    resize()
    window.addEventListener('resize', resize)

    const count = Math.min(72, Math.max(36, Math.floor(width / 22)))
    const createFlake = (randomY: boolean): Flake => {
      const isCrystal = Math.random() < 0.28
      const tintRoll = Math.random()
      const tint: Flake['tint'] =
        tintRoll < 0.6 ? 'ice' : tintRoll < 0.88 ? 'white' : 'gold'
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -14 - Math.random() * 40,
        radius: isCrystal ? 4.2 + Math.random() * 3.8 : 1.8 + Math.random() * 2.8,
        speedY: isCrystal ? 0.38 + Math.random() * 0.55 : 0.48 + Math.random() * 0.9,
        driftAmp: 0.35 + Math.random() * 0.75,
        driftSpeed: 0.008 + Math.random() * 0.014,
        phase: Math.random() * Math.PI * 2,
        opacity: isCrystal ? 0.42 + Math.random() * 0.32 : 0.45 + Math.random() * 0.38,
        isCrystal,
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.014,
        tint,
      }
    }

    const flakes: Flake[] = Array.from({ length: count }, () => createFlake(true))

    let rafId = 0
    let tick = 0

    const render = () => {
      tick += 1
      ctx.clearRect(0, 0, width, height)

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i]
        f.y += f.speedY
        f.x += Math.sin(tick * f.driftSpeed + f.phase) * f.driftAmp
        f.rotation += f.rotationSpeed

        if (f.y > height + 18) {
          flakes[i] = createFlake(false)
          continue
        }
        if (f.x < -18) f.x = width + 16
        if (f.x > width + 18) f.x = -16

        // Soft wintry colors that remain visible on warm cream paper
        const color =
          f.tint === 'gold'
            ? `rgba(176, 132, 56, ${f.opacity * 0.55})`
            : f.tint === 'ice'
              ? `rgba(148, 178, 194, ${f.opacity * 0.78})`
              : `rgba(255, 255, 255, ${Math.min(0.95, f.opacity + 0.15)})`

        if (f.isCrystal) {
          drawCrystal(ctx, f.x, f.y, f.radius, f.rotation, color)
        } else {
          ctx.beginPath()
          ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2)
          ctx.fillStyle = color
          ctx.fill()
          // Tiny crisp rim on white snow dots so they look adorable on warm paper
          if (f.tint === 'white') {
            ctx.strokeStyle = `rgba(164, 186, 198, ${f.opacity * 0.45})`
            ctx.lineWidth = 0.75
            ctx.stroke()
          }
        }
      }

      rafId = window.requestAnimationFrame(render)
    }

    rafId = window.requestAnimationFrame(render)

    return () => {
      window.cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
    }
  }, [snowEnabled])

  if (!snowEnabled) return null

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30"
    />
  )
}
