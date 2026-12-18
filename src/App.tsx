import { useEffect } from 'react'
import { Art } from './components/Art'
import { Countdown, Minimap, Stars, StringLights, Tape, useCountdown } from './components/Lockdown'
import { Wheel } from './components/Wheel'
import { EVENTS, FEST, type MelaEvent } from './data/events'

/** Adds `.is-live` to anything with [data-live] while it is on screen, so its scene plays. */
function useLive() {
  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>('[data-live]')
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.target.classList.toggle('is-live', e.isIntersecting)),
      { rootMargin: '0px 0px -10% 0px' },
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])
}

function wantedLevel(days: number) {
  // one star a week out, five on the last day
  return Math.max(1, Math.min(5, 5 - Math.floor(days / 7)))
}

function Skyline() {
  // city blocks on the left, carnival tents on the right
  return (
    <svg className="skyline" viewBox="0 0 1200 220" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <g fill="var(--night-2)">
        <path d="M0 220 V120 H60 V80 H120 V140 H170 V60 H240 V130 H290 V96 H350 V150 H400 V110 H450 V220 Z" />
        <path d="M620 220 L690 120 L760 220 Z M720 220 L820 90 L920 220 Z M880 220 L960 130 L1040 220 Z M1000 220 L1100 100 L1200 220 Z" />
      </g>
      <g fill="var(--window)">
        {[[76, 96], [92, 112], [186, 80], [206, 100], [186, 120], [306, 112], [366, 130], [420, 126], [16, 140], [256, 146]].map(([x, y]) => (
          <rect key={`${x}-${y}`} x={x} y={y} width="8" height="10" />
        ))}
      </g>
      <g stroke="var(--marigold)" strokeWidth="3" opacity="0.6">
        <path d="M820 90 V72 M1100 100 V82 M960 130 V116" />
      </g>
      <rect y="214" width="1200" height="6" fill="var(--night-3)" />
    </svg>
  )
}

const SPLATS: [string, string, string, number][] = [
  // left, top, colour, size(px)
  ['4%', '6%', 'var(--rani)', 140],
  ['82%', '14%', 'var(--peacock)', 110],
  ['70%', '58%', 'var(--marigold)', 160],
  ['-2%', '64%', 'var(--peacock)', 120],
  ['40%', '88%', 'var(--rani)', 100],
]

/** Paint hits the arena walls as it comes on screen. */
function Splats() {
  return (
    <div className="splats" aria-hidden="true">
      {SPLATS.map(([left, top, c, size], i) => (
        <svg key={i} className="splat" viewBox="0 0 100 100"
          style={{ left, top, width: size, color: c, animationDelay: `${i * 0.12}s`, rotate: `${i * 67}deg` }}>
          <path fill="currentColor" d="M50 14c6 10 14-4 20 6s-6 14 4 20 18-2 16 10-14 6-10 16 8 20-4 20-10-12-18-4-4 18-16 14-2-16-12-16-22 8-24-4 12-12 4-18-16-8-14-18 16 0 18-10-6-18 6-20 12 10 20 4z" />
          <circle cx="14" cy="18" r="5" fill="currentColor" />
          <circle cx="90" cy="86" r="4" fill="currentColor" />
          <circle cx="86" cy="12" r="3" fill="currentColor" />
        </svg>
      ))}
    </div>
  )
}

function Stall({ e, i }: { e: MelaEvent; i: number }) {
  return (
    <article className={`stall stall--c${i % 3}${e.wide ? ' stall--wide' : ''}`} data-live>
      <div className="awning" aria-hidden="true" />
      <div className="stall__body">
        <Art id={e.id} className="stall__art" />
        <h3 className="stall__name">{e.name}</h3>
        <p className="stall__line">{e.line}</p>
        <div className="stall__meta">
          <Stars filled={e.heat} label={`Heat ${e.heat} of 5`} />
        </div>
      </div>
    </article>
  )
}

export default function App() {
  useLive()
  const t = useCountdown(FEST.opensAt)
  const arena = EVENTS.filter((e) => e.zone === 'arena')
  const day = EVENTS.filter((e) => e.zone === 'day')
  const roam = EVENTS.filter((e) => e.zone === 'roam')
  const stage = EVENTS.filter((e) => e.zone === 'stage')
  const level = t.done ? 5 : wantedLevel(t.days)

  return (
    <>
      <header className={`hero${t.done ? ' hero--open' : ''}`}>
        <StringLights />
        <Skyline />
        <Wheel className="hero__wheel" />

        <div className="hud" aria-label="Wanted level">
          <Stars filled={level} label={`Wanted level ${level} of 5`} />
          <span className="hud__date">17.01.27</span>
        </div>

        <div className="hero__copy">
          <h1 className="title">
            <span className="title__mart">MART</span>
            <span className="title__mela">Mela</span>
          </h1>
          <p className="facts">
            <span>{FEST.date}</span>
            <span>{FEST.venue}</span>
          </p>
          <Countdown t={t} />
          <p className="hero__status">
            {t.done ? 'Come in. Everything is on.' : 'The fairground is sealed until the day.'}
          </p>
          <a className="cta" href="#lineup">
            See what's inside
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12l7 7 7-7" /></svg>
          </a>
        </div>

        <Tape tilt={-7} lifted={t.done} />
        <Tape tilt={4} reverse lifted={t.done} />
        <Minimap />
      </header>

      <main>
        <section id="lineup" className="zone zone--arena" aria-labelledby="arena-h" data-live>
          <div className="lasers" aria-hidden="true"><span /><span /><span /></div>
          <Splats />
          <div className="zone__head">
            <h2 id="arena-h">The arena</h2>
            <p className="zone__when">Laser tag, paintball, VR and PS5. Slots are limited, so registration opens before the day.</p>
          </div>
          <div className="stalls stalls--arena">
            {arena.map((e, i) => <Stall key={e.id} e={e} i={i} />)}
          </div>
        </section>

        <section className="zone zone--day" aria-labelledby="day-h">
          <div className="zone__head">
            <h2 id="day-h">The fairground</h2>
            <p className="zone__when">Rides, games, craft and food across the lawn.</p>
          </div>
          <div className="stalls">
            {day.map((e, i) => <Stall key={e.id} e={e} i={i} />)}
          </div>
        </section>

        <section className="zone zone--roam" aria-labelledby="roam-h">
          <div className="zone__head">
            <h2 id="roam-h">On the loose</h2>
            <p className="zone__when">Anywhere on campus. Keep your eyes open.</p>
          </div>
          <div className="parade" data-live aria-hidden="true">
            <div className="parade__track">
              {[...roam, ...roam].map((e, i) => (
                <div className="parade__walker" key={i}><Art id={e.id} /></div>
              ))}
            </div>
            <div className="parade__road" />
          </div>
          <ul className="roamers">
            {roam.map((e) => (
              <li key={e.id} className="roamer">
                <h3>{e.name}</h3>
                <p>{e.line}</p>
                <Stars filled={e.heat} label={`Heat ${e.heat} of 5`} />
              </li>
            ))}
          </ul>
        </section>

        <section className="zone zone--stage" aria-labelledby="stage-h">
          <div className="beams" aria-hidden="true"><span /><span /></div>
          <div className="zone__head">
            <h2 id="stage-h">After dark</h2>
            <p className="zone__when">The main stage, back to back, once the lights come on.</p>
          </div>
          <ol className="acts">
            {stage.map((e) => (
              <li key={e.id} className="act" data-live>
                <div className="act__text">
                  <h3>{e.name}</h3>
                  <p>{e.line}</p>
                  <Stars filled={e.heat} label={`Heat ${e.heat} of 5`} />
                </div>
                <Art id={e.id} className="act__art" />
              </li>
            ))}
          </ol>
        </section>
      </main>

      <footer className="close">
        <Tape tilt={-2} lifted={t.done} />
        <p className="close__big">See you at the gates.</p>
        <p className="facts facts--close">
          <span>{FEST.date}</span>
          <span>{FEST.venue}</span>
        </p>
        <p className="close__credit">Made by MART, the merch team of MDI Gurgaon.</p>
      </footer>
    </>
  )
}
