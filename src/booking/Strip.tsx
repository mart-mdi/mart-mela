import { useEffect, useMemo, useRef, useState } from 'react'
import { rpc, whoAmI, type State } from './api'
import { getLive, items, mark, publish, startOf, useLive } from './live'
import '../strip.css'

/** A scoreboard across the top of every page for whoever is signed in: what to do next, what is moving. */
export default function Strip() {
  const live = useLive(), [now, setNow] = useState(Date.now), [open, setOpen] = useState(false), [turn, setTurn] = useState(0)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t) }, [])
  useEffect(() => { // the booking page refreshes itself; elsewhere the strip asks, and only while something can move
    const ask = async () => {
      if (document.hidden || location.hash.startsWith('#/book')) return
      const l = getLive()
      if (l && (Date.now() - l.at < 55_000 || !l.s.bookings.some((b) => ['held', 'review', 'waitlist'].includes(b.status)) && Date.now() - l.at < 600_000)) return
      try {
        if (!(await whoAmI())) return mark(false)
        const s = await rpc<State | { allowed: false }>('my_state')
        if (s.allowed) publish(s); else mark(false)
      } catch { /* keep the last news; the next turn tries again */ }
    }
    void ask()
    const t = setInterval(() => void ask(), 60_000 + Math.random() * 20_000), on = () => void ask()
    document.addEventListener('visibilitychange', on)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', on) }
  }, [])
  useEffect(() => {
    if (!open) return
    const off = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('pointerdown', off); document.addEventListener('keydown', off); window.addEventListener('hashchange', close)
    function close() { setOpen(false) }
    return () => { document.removeEventListener('pointerdown', off); document.removeEventListener('keydown', off); window.removeEventListener('hashchange', close) }
  }, [open])

  const start = useMemo(() => (live ? startOf(live.s.bookings) : {}), [live])
  const list = live?.s.profile ? items(live.s, now + live.skew, start) : []
  const hold = open || list.length < 2 || !!list[0]?.urgent // something pressing stays put
  useEffect(() => {
    if (hold) return setTurn(0)
    const t = setInterval(() => setTurn((n) => n + 1), 5000)
    return () => clearInterval(t)
  }, [hold])

  const it = list[turn % list.length]
  if (!it) return null
  return (
    <div className="strip" ref={box}>
      <button className={it.urgent ? 'strip__bar strip__bar--hot' : 'strip__bar'} aria-expanded={open} aria-controls="strip-all" onClick={() => setOpen(!open)}>
        <span key={it.id} className="strip__item"><b>{it.chip}</b><span className="strip__text">{it.text}</span>{it.value && <strong>{it.value}</strong>}</span>
        <i aria-hidden="true">{list.length > 1 ? `+${list.length - 1}` : ''}</i><span className="sr">{open ? 'Close updates' : `Show all ${list.length} updates`}</span>
      </button>
      <ul id="strip-all" hidden={!open}>
        {list.map((x) => (
          <li key={x.id}><a href={`#/book?v=${x.to}`} onClick={() => setOpen(false)}><b>{x.chip}</b><span><strong>{x.text}</strong>{x.note}</span><em>{x.value}</em></a></li>
        ))}
      </ul>
    </div>
  )
}
