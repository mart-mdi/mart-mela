import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { rpc, slotName, when, type Booking, type MelaEvent, type State } from '../booking/api'
import { Bell } from '../booking/Bell'
import { Gate } from '../booking/Gate'
import { mmss, Passes, SavedPasses, statusNow } from '../booking/Passes'
import { keep, keepPage } from '../booking/saved'
import '../passes.css'

export default function Book() {
  return <Gate title="Your Mela" saved={(trying, retry) => <SavedPasses trying={trying} retry={retry} />}>{(s, email, reload) => <Inside s={s} email={email} reload={reload} />}</Gate>
}

const LIVE = ['held', 'review', 'confirmed', 'waitlist']
const SHORT: Record<string, string> = { held: 'Seat held, waiting for your payment', review: 'MART is checking your payment', confirmed: 'You are in', waitlist: 'On the waitlist' }
const asked = () => new URLSearchParams(location.hash.split('?')[1]).get('v')

function Inside({ s, email, reload }: { s: State; email: string; reload: () => Promise<void> }) {
  // the server's clock decides when booking opens, not the phone's
  const skew = useMemo(() => Date.parse(s.now) - Date.now(), [s.now])
  const [now, setNow] = useState(() => Date.now() + skew)
  const [editing, setEditing] = useState(false), [view, setView] = useState(asked)
  useEffect(() => { const t = setInterval(() => setNow(Date.now() + skew), 1000); return () => clearInterval(t) }, [skew])

  // Only people waiting on something ask again, once a minute at random offsets, never everyone together.
  const waiting = s.bookings.some((b) => ['held', 'review', 'waitlist'].includes(b.status))
  useEffect(() => {
    const again = () => { if (!document.hidden) void reload() }
    const t = waiting ? setInterval(again, 60_000 + Math.random() * 20_000) : 0
    document.addEventListener('visibilitychange', again)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', again) }
  }, [waiting, reload])

  useEffect(() => {
    const on = () => { if (location.hash.startsWith('#/book')) { setView(asked()); window.scrollTo(0, 0) } }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  const ready = s.bookings.filter((b) => b.status === 'confirmed').length, has = ready > 0
  useEffect(() => keep(s, email), [s, email])
  useEffect(() => { if (has) void keepPage() }, [has])
  const toPasses = useCallback(() => { location.hash = '#/book?v=passes' }, [])

  if (!s.profile || editing) return <Profile s={s} done={async () => { await reload(); setEditing(false) }} />
  const live = s.bookings.filter((b) => LIVE.includes(statusNow(b, now)))
  const passes = view === 'passes' || (view !== 'events' && s.bookings.length > 0) // passes come first once there is anything to show
  const bell = s.push_key && <section><Bell pushKey={s.push_key} /></section> // under the passes: at the door the pass comes first
  return (
    <>
      <section className="who">
        <nav className="flip" aria-label="Your Mela">
          <a href="#/book?v=passes" aria-current={passes ? 'page' : undefined}>My passes{ready > 0 && ` (${ready})`}</a>
          <a href="#/book?v=events" aria-current={passes ? undefined : 'page'}>{live.length ? 'Book more' : 'Book'}</a>
        </nav>
        {!passes && <p>Booking as <strong>{s.profile.name}</strong>, {s.profile.roll} <button className="link" onClick={() => setEditing(true)}>Edit</button></p>}
        {s.admin && <p><a className="link" href="#/desk">Open the MART desk</a></p>}
      </section>
      {!passes && bell}
      {passes ? <section><Passes s={s} now={now} reload={reload} />{!live.length && <p><a className="btn" href="#/book?v=events">Pick an event</a></p>}</section> : (
        <section className="events">
          {s.events.map((e) => <Event key={e.id} e={e} asked={s.follows.includes(e.id)} b={s.bookings.find((b) => b.event === e.id && LIVE.includes(statusNow(b, now)))} now={now} reload={reload} booked={toPasses} />)}
          {!s.events.length && <p>No events are set up yet.</p>}
        </section>
      )}
      {passes && bell}
    </>
  )
}

function Profile({ s, done }: { s: State; done: () => Promise<void> }) {
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  async function save(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    const f = new FormData(ev.currentTarget)
    setBusy(true); setErr('')
    try {
      await rpc('save_profile', { p_name: f.get('name'), p_roll: f.get('roll'), p_phone: String(f.get('phone')).replace(/\D/g, '').slice(-10) }, 3)
      await done()
    } catch (e) { setErr((e as Error).message); setBusy(false) }
  }
  return (
    <section>
      <h2>Your details</h2>
      <p>Fill these in now, so booking is a single tap later.</p>
      <form className="form" onSubmit={(e) => void save(e)}>
        <label>Full name<input name="name" autoComplete="name" required minLength={2} maxLength={80} defaultValue={s.profile?.name} /></label>
        <label>Roll number<input name="roll" autoCapitalize="characters" autoComplete="off" required maxLength={20} defaultValue={s.profile?.roll} /></label>
        <label>Mobile number<input name="phone" type="tel" inputMode="numeric" autoComplete="tel-national" required defaultValue={s.profile?.phone} /></label>
        {err && <p role="alert">{err}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save my details'}</button>
      </form>
    </section>
  )
}

function Event({ e, asked, b, now, reload, booked }: { e: MelaEvent; asked: boolean; b?: Booking; now: number; reload: () => Promise<void>; booked: () => void }) {
  const [busy, setBusy] = useState(0), [err, setErr] = useState('')
  const opens = e.opens_at ? Date.parse(e.opens_at) : Infinity
  const open = now >= opens && !(e.closes_at && now >= Date.parse(e.closes_at))

  async function remind() {
    setBusy(-1); setErr('')
    try { await rpc('follow', { p_event: e.id, p_on: !asked }, 3); await reload() } catch (x) { setErr((x as Error).message) } finally { setBusy(0) }
  }
  async function run(id: number, job: () => Promise<unknown>) {
    setBusy(id); setErr('')
    try { await job(); await reload(); booked() } catch (x) { setErr((x as Error).message) } finally { setBusy(0) }
  }

  return (
    <article className="ev">
      <h2>{e.name}</h2>
      <p className="ev__price">{e.price ? `₹${e.price}` : 'Free'}</p>
      <div className="ev__body">
        {b ? <p className="big">{e.slots.filter((t) => t.id === b.slot).map(slotName)}: {SHORT[b.status]}. <a className="link" href="#/book?v=passes">Open in My passes</a></p> : (
          <>
            {open ? (
              <>
                <p>Tap a slot to take a seat.{e.price > 0 && ' You then get a few minutes to pay.'}</p>
                <div className="slots">
                  {e.slots.map((t) => (
                    <button key={t.id} className="slot" disabled={!!busy} onClick={() => void run(t.id, () => rpc('claim', { p_slot: t.id }, 4))}>
                      <strong>{slotName(t)}</strong>
                      <span>{busy === t.id ? 'Booking…' : t.left > 0 ? `${t.left} left` : 'Full, join waitlist'}</span>
                    </button>
                  ))}
                </div>
              </>
            ) : <p>{opens === Infinity ? 'Opening time to be announced.' : now < opens ? <>Opens {when(e.opens_at!)}{opens - now < 3_600_000 && <strong className="tick"> in {mmss(opens - now)}</strong>}</> : 'Booking has closed.'}</p>}
            {now < opens && (asked
              ? <p>We will remind you. <button className="link" disabled={!!busy} onClick={() => void remind()}>Stop</button></p>
              : <p><button className="btn btn--ghost" disabled={!!busy} onClick={() => void remind()}>Remind me</button></p>)}
          </>
        )}
        {err && <p role="alert">{err}</p>}
      </div>
    </article>
  )
}
