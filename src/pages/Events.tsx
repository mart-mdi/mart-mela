import { EVENTS, ZONES } from '../data/events'

const base = import.meta.env.BASE_URL
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** A photo wall per zone. Events without a photo are set as big type under it. */
export function Events() {
  return (
    <main id="main" tabIndex={-1} className="page">
      <header className="top">
        <h1>Everything inside the tape</h1>
        <p className="big">Five corners of campus, one day. Some events will need a booking, and booking is still locked.</p>
      </header>

      <div className="jump" role="group" aria-label="Jump to a zone">
        {ZONES.map((z) => (
          <button key={z.key} type="button" onClick={() => document.getElementById(z.key)?.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' })}>{z.name}</button>
        ))}
      </div>

      {ZONES.map((z) => {
        const all = EVENTS.filter((e) => e.zone === z.key)
        const names = all.filter((e) => !e.photo)
        return (
          <section key={z.key} id={z.key} className="zone" aria-labelledby={`${z.key}-h`}>
            <h2 id={`${z.key}-h`}>{z.name}</h2>
            <p>{z.blurb}</p>
            <ul className="wall">
              {all.filter((e) => e.photo).map((e) => (
                <li key={e.id} className={`shotcard${e.span ? ` shotcard--${e.span}` : ''}`}>
                  <img src={base + e.photo} alt="" loading="lazy" />
                  <h3>{e.name}</h3>
                  <p>{e.line}</p>
                </li>
              ))}
            </ul>
            {names.length > 0 && (
              <ul className="names">
                {names.map((e) => <li key={e.id}><h3>{e.name}</h3><p>{e.line}</p></li>)}
              </ul>
            )}
          </section>
        )
      })}
    </main>
  )
}
