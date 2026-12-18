import { useEffect, useState } from 'react'

/* ---------- countdown ---------- */

export function useCountdown(targetIso: string) {
  const target = new Date(targetIso).getTime()
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])
  const left = Math.max(0, target - now)
  return {
    done: left === 0,
    days: Math.floor(left / 86_400_000),
    hours: Math.floor(left / 3_600_000) % 24,
    mins: Math.floor(left / 60_000) % 60,
    secs: Math.floor(left / 1000) % 60,
  }
}

const pad = (n: number) => String(n).padStart(2, '0')

export function Countdown({ t }: { t: ReturnType<typeof useCountdown> }) {
  if (t.done) {
    return (
      <div className="marquee marquee--open" role="status">
        <span className="marquee__open">Lockdown lifted. Gates are open.</span>
      </div>
    )
  }
  const cells: [string, string][] = [
    [String(t.days), t.days === 1 ? 'day' : 'days'],
    [pad(t.hours), 'hrs'],
    [pad(t.mins), 'min'],
    [pad(t.secs), 'sec'],
  ]
  return (
    <div className="marquee">
      <p className="sr-only">
        Lockdown lifts in {t.days} days, {t.hours} hours and {t.mins} minutes.
      </p>
      <div className="marquee__board" aria-hidden="true">
        {cells.map(([v, l], i) => (
          <div className="marquee__cell" key={l}>
            <span className="marquee__num">{v}</span>
            <span className="marquee__unit">{l}</span>
            {i < cells.length - 1 && <span className="marquee__colon">:</span>}
          </div>
        ))}
      </div>
    </div>
  )
}

/* ---------- crime-scene tape ---------- */

const TAPE = 'LOCKDOWN — MART MELA — DO NOT CROSS — 17.01.27 — '

export function Tape({ tilt, reverse, lifted }: { tilt: number; reverse?: boolean; lifted?: boolean }) {
  const run = TAPE.repeat(8)
  return (
    <div
      className={`tape${reverse ? ' tape--rev' : ''}${lifted ? ' tape--lifted' : ''}`}
      style={{ ['--tilt' as string]: `${tilt}deg` }}
      aria-hidden="true"
    >
      <div className="tape__track">
        <span>{run}</span>
        <span>{run}</span>
      </div>
    </div>
  )
}

/* ---------- wanted stars ---------- */

export function Stars({ filled, label }: { filled: number; label?: string }) {
  return (
    <span className="stars" role="img" aria-label={label ?? `${filled} out of 5`}>
      {Array.from({ length: 5 }, (_, i) => (
        <svg key={i} viewBox="0 0 24 24" className={i < filled ? 'star star--on' : 'star'} aria-hidden="true">
          <path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.6L12 17.2l-5.9 3.2 1.3-6.6-4.9-4.5 6.6-.8z" />
        </svg>
      ))}
    </span>
  )
}

/* ---------- string lights ---------- */

export function StringLights() {
  // two swags of bulbs hung across the top edge
  const swag = (x0: number, x1: number, sag: number, n: number, off: number) => {
    const pts = Array.from({ length: n }, (_, i) => {
      const t = (i + 0.5) / n
      const x = x0 + (x1 - x0) * t
      const y = 6 + sag * 4 * t * (1 - t)
      return { x, y, i: i + off }
    })
    return (
      <g key={x0}>
        <path d={`M${x0} 6 Q${(x0 + x1) / 2} ${6 + sag * 2} ${x1} 6`} fill="none" stroke="var(--wire)" strokeWidth="2" />
        {pts.map((p) => (
          <g key={p.i} className="bulb" style={{ animationDelay: `${(p.i % 5) * -0.4}s` }}>
            <rect x={p.x - 2.5} y={p.y - 1} width="5" height="5" fill="var(--wire)" />
            <ellipse cx={p.x} cy={p.y + 10} rx="5.5" ry="7.5" fill={['var(--bulb)', 'var(--rani)', 'var(--peacock)', 'var(--marigold)'][p.i % 4]} />
          </g>
        ))}
      </g>
    )
  }
  return (
    <svg className="lights" viewBox="0 0 1200 90" preserveAspectRatio="none" aria-hidden="true">
      {swag(0, 620, 58, 14, 0)}
      {swag(580, 1200, 70, 14, 14)}
    </svg>
  )
}

/* ---------- minimap ---------- */

export function Minimap() {
  return (
    <div className="minimap" aria-hidden="true">
      <svg viewBox="0 0 120 120">
        <defs>
          <clipPath id="mm"><circle cx="60" cy="60" r="56" /></clipPath>
        </defs>
        <g clipPath="url(#mm)">
          <rect width="120" height="120" fill="var(--map)" />
          {/* campus blocks */}
          <g fill="var(--map-block)">
            <rect x="14" y="18" width="30" height="20" rx="2" />
            <rect x="52" y="14" width="22" height="30" rx="2" />
            <rect x="82" y="22" width="28" height="18" rx="2" />
            <rect x="18" y="74" width="24" height="26" rx="2" />
            <rect x="80" y="70" width="26" height="30" rx="2" />
          </g>
          <path d="M0 56 H120 M60 0 V120" stroke="var(--map-road)" strokeWidth="7" />
          <circle cx="60" cy="60" r="56" className="minimap__sweep" fill="url(#sweep)" />
          <defs>
            <linearGradient id="sweep" x1="0" x2="1">
              <stop offset="0.5" stopColor="var(--peacock)" stopOpacity="0" />
              <stop offset="1" stopColor="var(--peacock)" stopOpacity="0.35" />
            </linearGradient>
          </defs>
        </g>
        <circle cx="60" cy="60" r="56" fill="none" stroke="var(--night)" strokeWidth="5" />
        <circle cx="60" cy="60" r="5" fill="var(--rani)" className="minimap__blip" />
        <path d="M60 47 l5 9 h-10z" fill="var(--chalk)" />
      </svg>
      <span className="minimap__label">MDI Gurgaon</span>
    </div>
  )
}
