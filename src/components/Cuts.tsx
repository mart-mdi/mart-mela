import { useEffect, useRef, useState } from 'react'

/*
 * Trailer cuts. Every ~13s the screen punches into three events in a row, full frame, each with
 * a giant title card, ~0.6s apiece, then snaps back to the scene. Each cut is a 1280px still of
 * the clip (public/cuts) pushed in hard, so a cut costs no video decode. The stills are fetched
 * a few seconds after load, once the opening has played.
 * Off for reduced motion.
 */

const base = import.meta.env.BASE_URL

const EVENTS: [string, string][] = [
  ['laser', 'Laser tag'],
  ['paintball', 'Paintball'],
  ['fire', 'Fire act'],
  ['bull', 'Bull ride'],
  ['wheel', 'Giant wheel'],
  ['bouncy', 'Jungle bouncy'],
  ['vr', 'VR games'],
  ['ps5', 'PS5 arena'],
  ['candy', 'Candy floss'],
  ['facepaint', 'Face paint'],
  ['booth', 'Game stalls'],
  ['balloons', 'Balloon shooting'],
]

// portrait screens crop hard: keep the subject in frame
const FOCUS: Record<string, string> = { laser: '16% 50%', paintball: '40% 50%', vr: '65% 50%', bull: '55% 50%' }

const HIT = 620
const FIRST = 8500
const EVERY = 13000

export function Cuts() {
  const [shot, setShot] = useState<{ i: number; n: number } | null>(null)
  const next = useRef(0)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timers: number[] = []
    // warm the stills so no cut ever shows a blank frame
    timers.push(window.setTimeout(() => EVENTS.forEach(([v]) => { new Image().src = `${base}cuts/${v}.jpg` }), 4500))
    const run = () => {
      if (document.hidden) return
      timers.length = 0
      for (let k = 0; k < 3; k++) {
        timers.push(window.setTimeout(() => {
          setShot({ i: next.current % EVENTS.length, n: k })
          next.current++
        }, k * HIT))
      }
      timers.push(window.setTimeout(() => setShot(null), 3 * HIT))
    }
    timers.push(window.setTimeout(run, FIRST))
    const loop = window.setInterval(run, EVERY)
    return () => { timers.forEach(clearTimeout); clearInterval(loop) }
  }, [])

  if (!shot) return null
  const [v, name] = EVENTS[shot.i]
  return (
    <div className={`cut cut--${shot.n}`} key={`${shot.i}-${shot.n}`} aria-hidden="true">
      <img className="cut__img" src={`${base}cuts/${v}.jpg`} alt="" style={{ objectPosition: FOCUS[v] }} />
      <p className="cut__card">
        <span className="cut__word" data-word={name}>{name}</span>
        <span className="cut__meta">Unlocks 16.01.27</span>
      </p>
    </div>
  )
}
