import { useEffect, useRef } from 'react'

/** Sparks rising off the burning title. Canvas, paused when the tab is hidden, off for reduced motion. */
export function Embers() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const c = ref.current
    if (!c || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const ctx = c.getContext('2d')
    if (!ctx) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    let w = 0
    let h = 0
    const resize = () => {
      w = c.clientWidth
      h = c.clientHeight
      c.width = w * dpr
      c.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    const count = w < 700 ? 35 : 60
    const spawn = (p: Partial<Ember> = {}): Ember => ({
      x: w * (0.15 + Math.random() * 0.7),
      y: h * (0.55 + Math.random() * 0.25),
      vx: (Math.random() - 0.5) * 0.4,
      vy: -(0.5 + Math.random() * 1.4),
      r: 0.6 + Math.random() * 1.8,
      life: 0,
      max: 90 + Math.random() * 140,
      ...p,
    })
    const embers = Array.from({ length: count }, () => spawn({ life: Math.random() * 200 }))

    let raf = 0
    const tick = () => {
      ctx.clearRect(0, 0, w, h)
      ctx.globalCompositeOperation = 'lighter'
      for (let i = 0; i < embers.length; i++) {
        const e = embers[i]
        e.life++
        e.x += e.vx + Math.sin((e.life + i * 13) / 18) * 0.35
        e.y += e.vy
        const t = e.life / e.max
        if (t >= 1) { embers[i] = spawn(); continue }
        const a = t < 0.15 ? t / 0.15 : 1 - (t - 0.15) / 0.85
        ctx.fillStyle = `rgba(255, ${150 + Math.round(90 * (1 - t))}, ${60 * (1 - t)}, ${a * 0.9})`
        ctx.beginPath()
        ctx.arc(e.x, e.y, e.r * (1 - t * 0.5), 0, Math.PI * 2)
        ctx.fill()
      }
      raf = requestAnimationFrame(tick)
    }
    const onVis = () => {
      cancelAnimationFrame(raf)
      if (!document.hidden) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    document.addEventListener('visibilitychange', onVis)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])

  return <canvas ref={ref} className="embers" aria-hidden="true" />
}

interface Ember { x: number; y: number; vx: number; vy: number; r: number; life: number; max: number }
