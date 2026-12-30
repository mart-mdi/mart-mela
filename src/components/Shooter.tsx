import { useEffect, useState } from 'react'

/*
 * The page is a range: click or tap anywhere (except the tape) and a paintball hits the camera
 * lens, with a firework bursting at the same spot. Splats drip in, hang for a moment and fade.
 * On pages that scroll it listens for clicks, so a thumb dragging the page doesn't fire.
 * At most eight on screen. Off for reduced motion.
 */

const PAINT = ['#ff2f8e', '#c6ff2e', '#2fe0ff', '#ff8a1f', '#ffd21f', '#b56bff']

interface Splat { id: number; x: number; y: number; d: string; c: string; size: number; rot: number }

// an irregular blob: a ring of points at jittered radii, with a few long spikes for the splash
function blob() {
  const n = 18
  const pts: string[] = []
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    const r = i % 4 === 0 ? 46 + Math.random() * 12 : 30 + Math.random() * 10
    pts.push(`${(50 + Math.cos(a) * r).toFixed(1)},${(50 + Math.sin(a) * r).toFixed(1)}`)
  }
  return `M${pts.join(' L')} Z`
}

let uid = 0

export function Shooter({ on = 'pointerdown' }: { on?: 'pointerdown' | 'click' }) {
  const [splats, setSplats] = useState<Splat[]>([])

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const onDown = (e: PointerEvent) => {
      if ((e.target as Element).closest('.tape, a, button, input, label, summary')) return
      window.dispatchEvent(new CustomEvent('mela:shot', { detail: { x: e.clientX, y: e.clientY } }))
      const s: Splat = {
        id: ++uid,
        x: e.clientX,
        y: e.clientY,
        d: blob(),
        c: PAINT[Math.floor(Math.random() * PAINT.length)],
        size: 90 + Math.random() * 70,
        rot: Math.random() * 360,
      }
      setSplats((all) => [...all.slice(-7), s])
      window.setTimeout(() => setSplats((all) => all.filter((x) => x.id !== s.id)), 2600)
    }
    window.addEventListener(on, onDown)
    return () => window.removeEventListener(on, onDown)
  }, [on])

  return (
    <div className={`range${on === 'click' ? ' range--page' : ''}`} aria-hidden="true">
      {splats.map((s) => (
        <svg
          key={s.id}
          className="splat"
          viewBox="0 0 100 100"
          style={{ left: s.x, top: s.y, width: s.size, height: s.size, rotate: `${s.rot}deg`, color: s.c }}
        >
          <path d={s.d} fill="currentColor" />
          <circle cx="50" cy="50" r="14" fill="#fff" opacity="0.18" />
          <circle cx={92} cy={30} r="4" fill="currentColor" />
          <circle cx={12} cy={78} r="3" fill="currentColor" />
          <circle cx={70} cy={96} r="2.5" fill="currentColor" />
        </svg>
      ))}
    </div>
  )
}
