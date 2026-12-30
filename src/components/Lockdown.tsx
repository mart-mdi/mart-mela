import { useEffect, useRef, useState } from 'react'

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
const DIGITS = '0123456789'.split('')

/** One digit on a drum: the strip rolls to the new value instead of swapping text. */
function Drum({ d }: { d: string }) {
  return (
    <span className="drum">
      <span className="drum__strip" style={{ transform: `translateY(${-Number(d) * 10}%)` }}>
        {DIGITS.map((n) => <span key={n}>{n}</span>)}
      </span>
    </span>
  )
}

export function Countdown({ t }: { t: ReturnType<typeof useCountdown> }) {
  if (t.done) return <p className="count count--open" role="status">Lockdown lifted</p>
  const cells: [string, string][] = [
    [pad(t.days), 'days'],
    [pad(t.hours), 'hrs'],
    [pad(t.mins), 'min'],
    [pad(t.secs), 'sec'],
  ]
  return (
    <div className="count">
      <p className="sr-only">Lockdown lifts in {t.days} days, {t.hours} hours and {t.mins} minutes.</p>
      {cells.map(([v, l]) => (
        <div className="count__cell" key={l} aria-hidden="true">
          {/* a flash behind the seconds each time they change: remounted by its key, so it replays */}
          {l === 'sec' && <span className="count__tick" key={v} />}
          <span className="count__num">{v.split('').map((d, i) => <Drum key={i} d={d} />)}</span>
          <span className="count__unit">{l}</span>
        </div>
      ))}
    </div>
  )
}

const TAPE = ['Police line', 'Do not cross', 'MART Mela', 'Lockdown 16.01.27']

/**
 * Police tape, printed like the real roll: words in fixed panels, not a ticker. The layers on
 * top (crease lines, a sheen that rolls along it in the wind) are CSS. Poke it and it twangs.
 */
export function Tape({ className, words = TAPE }: { className: string; words?: string[] }) {
  const ref = useRef<HTMLDivElement>(null)
  const twang = () => {
    window.dispatchEvent(new Event('mela:poke'))
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    ref.current?.animate(
      [{ scale: '1 1' }, { scale: '1 1.5' }, { scale: '1 0.75' }, { scale: '1 1.18' }, { scale: '1 0.94' }, { scale: '1 1' }],
      { duration: 650, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' },
    )
  }
  return (
    <div ref={ref} className={`tape ${className}`} aria-hidden="true" onPointerDown={twang}>
      <div className="tape__print">
        {Array.from({ length: 5 }, (_, k) => words.map((w, i) => <span key={`${k}${i}`}>{w}</span>))}
      </div>
    </div>
  )
}

export function Padlock({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 48 56" aria-hidden="true">
      <path d="M14 24 V16 a10 10 0 0 1 20 0 V24" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <rect x="6" y="23" width="36" height="29" rx="6" fill="currentColor" />
      <circle cx="24" cy="35" r="4" fill="var(--lock-hole)" />
      <rect x="22" y="36" width="4" height="9" rx="2" fill="var(--lock-hole)" />
    </svg>
  )
}
