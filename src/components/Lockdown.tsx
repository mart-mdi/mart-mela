import { useEffect, useState } from 'react'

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
          <span className="count__num">{v}</span>
          <span className="count__unit">{l}</span>
        </div>
      ))}
    </div>
  )
}

const TAPE = 'POLICE LINE — DO NOT CROSS — MART MELA — LOCKDOWN — 17.01.27 — '

export function Tape({ className, reverse }: { className: string; reverse?: boolean }) {
  const run = TAPE.repeat(6)
  return (
    <div className={`tape ${className}${reverse ? ' tape--rev' : ''}`} aria-hidden="true">
      <div className="tape__track"><span>{run}</span><span>{run}</span></div>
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
