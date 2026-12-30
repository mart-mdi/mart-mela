import { useEffect, useRef, useState } from 'react'
import { Star } from '../components/Hud'
import { Shot } from '../components/Panel'
import { Scene } from '../components/Scene'
import { Shooter } from '../components/Shooter'
import { EVENTS, ZONES, type MelaEvent, type Zone } from '../data/events'

const base = import.meta.env.BASE_URL
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

function Card({ e }: { e: MelaEvent }) {
  return (
    <li className={`card card--${e.photo ? 'shot' : 'poster'} card--${e.id}${e.span ? ` card--${e.span}` : ''}`}>
      {e.clip
        ? <Shot s={{ label: e.name, video: e.clip, at: 'card__pic', focus: '50% 40%' }} order={0} lazy />
        : e.photo && <img className="card__pic" src={base + e.photo} alt="" loading="lazy" />}
      <h3>{e.name}</h3>
      <p>{e.line}</p>
      <p className="heat"><span className="sr-only">Heat: {e.heat} out of 5</span>
        {Array.from({ length: 5 }, (_, i) => <span key={i} className={i < e.heat ? 'is-hot' : undefined}><Star /></span>)}
      </p>
    </li>
  )
}

/** An evidence wall per zone: prints and posters taped up crooked, with the zone tabs on tape. */
export function Events() {
  const [at, setAt] = useState<Zone>('games')
  const strip = useRef<HTMLDivElement>(null)

  // the strip marks whichever zone is under the middle of the screen
  useEffect(() => {
    const io = new IntersectionObserver((es) => {
      const hit = es.find((x) => x.isIntersecting)
      if (hit) setAt(hit.target.id as Zone)
    }, { rootMargin: '-45% 0px -54%' })
    ZONES.forEach((z) => io.observe(document.getElementById(z.key)!))
    return () => io.disconnect()
  }, [])
  useEffect(() => {
    const s = strip.current
    const b = s?.querySelector<HTMLElement>('[aria-current]')
    if (s && b) s.scrollTo({ left: b.offsetLeft - (s.clientWidth - b.offsetWidth) / 2, behavior: calm() ? 'auto' : 'smooth' })
  }, [at])

  return (
    <main id="main" tabIndex={-1} className="page">
      <Scene clips={['laser', 'fire']} sign="strip" title={['Inside the tape']}>
        <p className="big">Five corners of campus, one day. The stars show how wild it gets.</p>
        <p>Some events will need a booking, and booking is still locked.</p>
      </Scene>

      <div className="jump" role="group" aria-label="Jump to a zone" ref={strip}>
        {ZONES.map((z) => (
          <button key={z.key} type="button" aria-current={z.key === at || undefined} onClick={() => document.getElementById(z.key)?.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' })}>{z.name}</button>
        ))}
      </div>

      {ZONES.map((z) => (
        <section key={z.key} id={z.key} className={`zone zone--${z.key}`} aria-labelledby={`${z.key}-h`}>
          <h2 id={`${z.key}-h`}>{z.name}</h2>
          <p className="big">{z.blurb}</p>
          <ul className="evidence">{EVENTS.filter((e) => e.zone === z.key).map((e) => <Card key={e.id} e={e} />)}</ul>
        </section>
      ))}
      <Shooter on="click" />
    </main>
  )
}
