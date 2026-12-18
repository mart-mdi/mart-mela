import { useEffect, useRef } from 'react'

const CX = 300
const CY = 300
const RIM = 250
const SPOKES = 16
const CAB_COLORS = ['var(--rani)', 'var(--marigold)', 'var(--peacock)', 'var(--chalk)']

/**
 * The giant wheel. Idles at a slow turn and picks up speed with scroll, like it's
 * being pushed by the crowd. Cabins stay level and swing a little.
 */
export function Wheel({ className }: { className?: string }) {
  const rotor = useRef<SVGGElement>(null)
  const cabs = useRef<(SVGGElement | null)[]>([])

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    let angle = 8
    let spin = 0 // extra speed from scrolling, decays
    let lastY = window.scrollY
    let last = performance.now()
    let raf = 0

    const paint = (a: number, swing: number) => {
      rotor.current?.setAttribute('transform', `rotate(${a} ${CX} ${CY})`)
      cabs.current.forEach((c, i) => {
        if (!c) return
        const s = swing * Math.sin(i * 1.7)
        c.setAttribute('transform', `rotate(${-a + s})`)
      })
    }

    const tick = (now: number) => {
      const dt = Math.min(64, now - last) / 1000
      last = now
      const y = window.scrollY
      spin += (y - lastY) * 0.35
      lastY = y
      spin *= Math.pow(0.04, dt) // ease back to idle
      angle = (angle + dt * 7 + spin * dt) % 360
      paint(angle, Math.max(-14, Math.min(14, spin * 0.05)))
      raf = requestAnimationFrame(tick)
    }

    const start = () => {
      cancelAnimationFrame(raf)
      if (reduce.matches) paint(angle, 0)
      else raf = requestAnimationFrame((t) => { last = t; tick(t) })
    }
    start()
    reduce.addEventListener('change', start)
    return () => { cancelAnimationFrame(raf); reduce.removeEventListener('change', start) }
  }, [])

  const spokes = Array.from({ length: SPOKES }, (_, i) => (i * 360) / SPOKES)

  return (
    <svg className={className} viewBox="0 0 600 720" aria-hidden="true">
      {/* legs */}
      <g stroke="var(--chalk)" strokeWidth="10" strokeLinecap="round" fill="none" opacity="0.92">
        <path d="M300 300 L150 712 M300 300 L450 712" />
        <path d="M206 560 L394 560 M178 640 L422 640" strokeWidth="6" />
        <path d="M300 300 L210 712 M300 300 L390 712" strokeWidth="5" opacity="0.6" />
      </g>
      <g ref={rotor} transform={`rotate(8 ${CX} ${CY})`}>
        <circle cx={CX} cy={CY} r={RIM} fill="none" stroke="var(--marigold)" strokeWidth="8" />
        <circle cx={CX} cy={CY} r={RIM - 34} fill="none" stroke="var(--marigold)" strokeWidth="3" opacity="0.7" />
        <circle cx={CX} cy={CY} r={92} fill="none" stroke="var(--rani)" strokeWidth="6" />
        <g stroke="var(--chalk)" strokeWidth="3" opacity="0.75">
          {spokes.map((a) => {
            const r = (a * Math.PI) / 180
            return <line key={a} x1={CX} y1={CY} x2={CX + RIM * Math.cos(r)} y2={CY + RIM * Math.sin(r)} />
          })}
        </g>
        {/* lacing between rims */}
        <g stroke="var(--marigold)" strokeWidth="2" opacity="0.55">
          {spokes.map((a, i) => {
            const r1 = (a * Math.PI) / 180
            const r2 = (spokes[(i + 1) % SPOKES] * Math.PI) / 180
            return (
              <line key={a} x1={CX + RIM * Math.cos(r1)} y1={CY + RIM * Math.sin(r1)}
                x2={CX + (RIM - 34) * Math.cos(r2)} y2={CY + (RIM - 34) * Math.sin(r2)} />
            )
          })}
        </g>
        {/* rim bulbs */}
        <g className="wheel-bulbs">
          {Array.from({ length: 48 }, (_, i) => {
            const r = (i * 7.5 * Math.PI) / 180
            return (
              <circle key={i} cx={CX + RIM * Math.cos(r)} cy={CY + RIM * Math.sin(r)} r="5"
                fill={i % 3 === 0 ? 'var(--rani)' : i % 3 === 1 ? 'var(--bulb)' : 'var(--peacock)'}
                style={{ animationDelay: `${(i % 6) * -0.35}s` }} />
            )
          })}
        </g>
        {spokes.map((a, i) => {
          const r = (a * Math.PI) / 180
          return (
            <g key={a} transform={`translate(${CX + RIM * Math.cos(r)} ${CY + RIM * Math.sin(r)})`}>
              <g ref={(el) => { cabs.current[i] = el }}>
                <line x1="0" y1="0" x2="0" y2="16" stroke="var(--chalk)" strokeWidth="3" />
                <path d="M-20 16 h40 l-4 8 h-32 z" fill={CAB_COLORS[i % 4]} />
                <rect x="-17" y="24" width="34" height="24" rx="4" fill={CAB_COLORS[i % 4]} />
                <rect x="-11" y="28" width="22" height="9" rx="2" fill="var(--night)" opacity="0.85" />
              </g>
            </g>
          )
        })}
      </g>
      <circle cx={CX} cy={CY} r="26" fill="var(--rani)" stroke="var(--chalk)" strokeWidth="6" />
      <circle cx={CX} cy={CY} r="8" fill="var(--chalk)" />
    </svg>
  )
}
