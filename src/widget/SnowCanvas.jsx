import { useEffect, useRef } from 'react'
import { createSnow, step, COLS } from './snow.js'

// Сугробы переживают закрытие окна: при следующем открытии снег лежит там же.
let remembered = null

const COLOR_NAMES = ['flake', 'flake-edge', 'drift-top', 'drift-bottom', 'drift-rim', 'back-top', 'back-bottom']

function readColors(el) {
  const style = getComputedStyle(el)
  const colors = {}
  for (const name of COLOR_NAMES) colors[name] = style.getPropertyValue(`--snow-${name}`).trim() || '#fff'
  return colors
}

// Контур сугроба плавной кривой через середины между точками.
function tracePath(ctx, w, h, heights, scale, shift) {
  const pts = Array.from({ length: COLS }, (_, i) => {
    let sum = 0
    for (let k = -3; k <= 3; k++) sum += heights[(i + shift + k + COLS) % COLS] * (4 - Math.abs(k))
    return [(i / (COLS - 1)) * w, h * (1 - (sum / 16) * scale)]
  })
  ctx.beginPath()
  ctx.moveTo(0, h)
  ctx.lineTo(pts[0][0], pts[0][1])
  for (let i = 1; i < pts.length; i++) {
    const mx = (pts[i - 1][0] + pts[i][0]) / 2
    const my = (pts[i - 1][1] + pts[i][1]) / 2
    ctx.quadraticCurveTo(pts[i - 1][0], pts[i - 1][1], mx, my)
  }
  ctx.lineTo(w, pts[pts.length - 1][1])
  ctx.lineTo(w, h)
  ctx.closePath()
}

function drawDrift(ctx, w, h, heights, scale, shift, top, bottom, rim) {
  tracePath(ctx, w, h, heights, scale, shift)
  const gradient = ctx.createLinearGradient(0, h * (1 - 0.3 * scale), 0, h)
  gradient.addColorStop(0, top)
  gradient.addColorStop(1, bottom)
  ctx.fillStyle = gradient
  ctx.fill()
  if (rim) {
    ctx.strokeStyle = rim
    ctx.lineWidth = 1.5
    ctx.stroke()
  }
}

function drawFlakes(ctx, flakes, colors, near) {
  for (const f of flakes) {
    if ((f.z >= 0.45) !== near) continue
    ctx.globalAlpha = 0.35 + f.z * 0.6
    if (f.z > 0.8) {
      ctx.fillStyle = colors.flake
      ctx.globalAlpha = 0.18
      ctx.beginPath()
      ctx.arc(f.x, f.y, f.r * 1.9, 0, Math.PI * 2)
      ctx.fill()
      ctx.globalAlpha = 0.95
    }
    ctx.fillStyle = colors.flake
    ctx.beginPath()
    ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2)
    ctx.fill()
    if (f.r > 1.6) {
      ctx.strokeStyle = colors['flake-edge']
      ctx.lineWidth = 0.8
      ctx.stroke()
    }
  }
  ctx.globalAlpha = 1
}

export function SnowCanvas() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext?.('2d')
    if (!ctx) return
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    let state = null
    let colors = readColors(canvas)
    let themeName = document.documentElement.dataset.theme
    let raf = 0
    let last = 0

    const draw = () => {
      const { w, h, heights, flakes } = state
      ctx.clearRect(0, 0, w, h)
      drawFlakes(ctx, flakes, colors, false)
      drawDrift(ctx, w, h, heights, 0.72, COLS >> 2, colors['back-top'], colors['back-bottom'], null)
      drawFlakes(ctx, flakes, colors, true)
      drawDrift(ctx, w, h, heights, 1, 0, colors['drift-top'], colors['drift-bottom'], colors['drift-rim'])
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      const w = Math.max(1, Math.round(rect.width))
      const h = Math.max(1, Math.round(rect.height))
      if (state && state.w === w && state.h === h) return
      const dpr = window.devicePixelRatio || 1
      canvas.width = w * dpr
      canvas.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const heights = state ? state.heights : remembered
      state = createSnow({ w, h, count: Math.min(90, Math.max(35, Math.round(w / 5))), heights })
      if (reduced && !state.heights.some((v) => v > 0)) state.heights.fill(0.05)
      draw()
    }

    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000 || 0)
      last = now
      if (document.documentElement.dataset.theme !== themeName) {
        themeName = document.documentElement.dataset.theme
        colors = readColors(canvas)
      }
      step(state, dt)
      draw()
      raf = requestAnimationFrame(frame)
    }

    resize()
    window.addEventListener('resize', resize)
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(resize)
    observer?.observe(canvas)
    if (!reduced) raf = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      observer?.disconnect()
      remembered = Float32Array.from(state.heights)
    }
  }, [])

  return <canvas ref={canvasRef} className="chat-snow" aria-hidden="true" />
}
