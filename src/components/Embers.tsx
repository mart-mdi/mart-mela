import { useEffect, useRef } from 'react'

/*
 * Sparks rising off the burning title, and fireworks going up over the fest every few seconds.
 * One canvas, one loop, paused when the tab is hidden, off for reduced motion. Drawn at a capped
 * resolution: sparks are soft, so they don't need retina pixels.
 */

const COLOURS = ['255,214,90', '255,90,140', '90,220,255', '255,250,235', '255,140,40']

export function Embers() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const c = ref.current
    if (!c || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const ctx = c.getContext('2d')
    if (!ctx) return

    const dpr = Math.min(window.devicePixelRatio || 1, 1.25)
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
    const phone = w < 700

    const count = phone ? 35 : 60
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

    // fireworks: a rocket climbs, then bursts into streaking sparks that fall and fade
    const rockets: Rocket[] = []
    const sparks: Spark[] = []
    let next = 300 // frames until the first launch: after the opening has played
    const launch = () => {
      const side = Math.random() < 0.5 ? 0.08 + Math.random() * 0.24 : 0.68 + Math.random() * 0.24
      rockets.push({ x: w * side, y: h, vy: -(h * 0.011 + Math.random() * h * 0.004), top: h * (0.08 + Math.random() * 0.22) })
    }
    const burst = (x: number, y: number) => {
      const n = phone ? 44 : 70
      const col = COLOURS[Math.floor(Math.random() * COLOURS.length)]
      const col2 = Math.random() < 0.4 ? COLOURS[Math.floor(Math.random() * COLOURS.length)] : col
      const speed = (phone ? 3.2 : 4.4) * (0.8 + Math.random() * 0.4)
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + Math.random() * 0.2
        const v = speed * (0.55 + Math.random() * 0.45)
        sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: 55 + Math.random() * 35, col: i % 2 ? col : col2 })
      }
    }

    // the simulation is per frame, so cap it at ~60 steps a second: on a 120Hz screen it would
    // otherwise run at double speed
    // a shot fired at the page bursts right where it landed
    const onShot = (e: Event) => {
      const { x, y } = (e as CustomEvent<{ x: number; y: number }>).detail
      const r = c.getBoundingClientRect()
      burst(x - r.left, y - r.top)
    }
    window.addEventListener('mela:shot', onShot)

    let raf = 0
    let last = 0
    const tick = (now: number) => {
      if (now - last < 15) { raf = requestAnimationFrame(tick); return }
      last = now
      ctx.clearRect(0, 0, w, h)
      ctx.globalCompositeOperation = 'lighter'

      if (--next <= 0) { launch(); next = 110 + Math.random() * 130 }

      ctx.lineCap = 'round'
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i]
        r.y += r.vy
        r.vy *= 0.985
        ctx.strokeStyle = 'rgba(255,220,160,0.9)'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(r.x, r.y)
        ctx.lineTo(r.x, r.y - r.vy * 5)
        ctx.stroke()
        if (r.y <= r.top || r.vy > -1.5) { burst(r.x, r.y); rockets.splice(i, 1) }
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i]
        s.life++
        s.vx *= 0.955
        s.vy = s.vy * 0.955 + 0.06
        s.x += s.vx
        s.y += s.vy
        const t = s.life / s.max
        if (t >= 1) { sparks.splice(i, 1); continue }
        // late in life the spark crackles: it flickers out instead of fading evenly
        const a = (1 - t) * (t > 0.6 && Math.random() < 0.35 ? 0.2 : 1)
        ctx.strokeStyle = `rgba(${s.col},${a})`
        ctx.lineWidth = 2.2 * (1 - t * 0.6)
        ctx.beginPath()
        ctx.moveTo(s.x, s.y)
        ctx.lineTo(s.x - s.vx * 3, s.y - s.vy * 3)
        ctx.stroke()
      }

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
      window.removeEventListener('mela:shot', onShot)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])

  return <canvas ref={ref} className="embers" aria-hidden="true" />
}

interface Ember { x: number; y: number; vx: number; vy: number; r: number; life: number; max: number }
interface Rocket { x: number; y: number; vy: number; top: number }
interface Spark { x: number; y: number; vx: number; vy: number; life: number; max: number; col: string }
