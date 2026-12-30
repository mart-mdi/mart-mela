import { slotName, when, type Today as T } from '../booking/api'
import { go, many, rupees } from './shared'

const state = (e: T['events'][number], now: number) => {
  if (!e.opens_at) return 'Locked, no opening time'
  if (Date.parse(e.opens_at) > now) return `Opens ${when(e.opens_at)}`
  return e.closes_at && Date.parse(e.closes_at) <= now ? 'Closed' : 'Open'
}

export function Today({ t, lead }: { t: T; lead: boolean }) {
  const now = Date.parse(t.now), slots = t.events.flatMap((e) => e.slots)
  const sum = (k: 'taken' | 'capacity' | 'waiting' | 'to_check' | 'confirmed' | 'here') => slots.reduce((n, s) => n + s[k], 0)
  const urgent = t.jobs.filter((j) => j.urgent && !j.done_at), locked = t.events.filter((e) => !e.opens_at).length
  const soon = t.events.filter((e) => e.opens_at && Date.parse(e.opens_at) > now && Date.parse(e.opens_at) - now < 86_400_000)
  return (
    <>
      <dl className="tally">
        <div><dt>Students</dt><dd>{t.people.toLocaleString('en-IN')}</dd></div>
        <div><dt>Seats taken</dt><dd>{sum('taken').toLocaleString('en-IN')}<small> of {sum('capacity').toLocaleString('en-IN')}</small></dd></div>
        <div><dt>On waitlists</dt><dd>{sum('waiting').toLocaleString('en-IN')}</dd></div>
        <div><dt>Checked in</dt><dd>{sum('here').toLocaleString('en-IN')}<small> of {sum('confirmed').toLocaleString('en-IN')}</small></dd></div>
        <div><dt>Received</dt><dd>{rupees(t.received)}{t.claimed > 0 && <small> + {rupees(t.claimed)} to check</small>}</dd></div>
      </dl>

      <h2>Needs you</h2>
      <ul className="todo">
        {urgent.map((j) => <li key={j.id}><button onClick={() => go('jobs')}><strong>{j.title}</strong>{[j.place, j.owner].filter(Boolean).join(', ') || 'Urgent job'}</button></li>)}
        {sum('to_check') > 0 && <li><button onClick={() => go('payments')}><strong>{many(sum('to_check'), 'payment')} to check</strong>{rupees(t.claimed)} sent by students</button></li>}
        {soon.map((e) => <li key={e.id}><button onClick={() => go('people', { e: e.id })}><strong>{e.name} opens soon</strong>{when(e.opens_at!)}</button></li>)}
        {lead && locked > 0 && <li><button onClick={() => go('events')}><strong>{many(locked, 'event')} without an opening time</strong>Students cannot book {locked === 1 ? 'it' : 'them'} yet</button></li>}
        {!urgent.length && !sum('to_check') && !soon.length && !(lead && locked) && <li className="todo__none">Nothing right now.</li>}
      </ul>

      <h2>Events</h2>
      {t.events.map((e) => (
        <section key={e.id} className="board">
          <h3>{e.name}<span>{e.price ? rupees(e.price) : 'Free'}. {state(e, now)}</span></h3>
          <ul>
            {e.slots.map((s) => (
              <li key={s.id}><button onClick={() => go('people', { s: String(s.id) })}>
                <span className="board__slot">{slotName(s)}</span>
                <span className="board__bar" aria-hidden="true"><i style={{ scale: `${s.capacity ? Math.min(1, s.taken / s.capacity) : 0} 1` }} /><b style={{ scale: `${s.capacity ? Math.min(1, s.here / s.capacity) : 0} 1` }} /></span>
                <span className="board__n">{s.taken}/{s.capacity}{s.taken >= s.capacity && s.capacity > 0 && ' full'}</span>
                <span className="board__more">{[s.here && `${s.here} here`, s.waiting && `${s.waiting} waiting`, s.to_check && `${s.to_check} to check`].filter(Boolean).join(', ')}</span>
              </button></li>
            ))}
            {!e.slots.length && <li className="todo__none">No slots yet.</li>}
          </ul>
        </section>
      ))}
    </>
  )
}
