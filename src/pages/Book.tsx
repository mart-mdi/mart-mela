import qrcode from 'qrcode-generator'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { rpc, uploadShot, when, type Booking, type MelaEvent, type State } from '../booking/api'
import { Gate } from '../booking/Gate'

export default function Book() {
  return <Gate title="Book your slots">{(s, _email, reload) => <Inside s={s} reload={reload} />}</Gate>
}

const LIVE = ['held', 'review', 'confirmed', 'waitlist']
const mmss = (ms: number) => { const t = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}` }

function Inside({ s, reload }: { s: State; reload: () => Promise<void> }) {
  // the server's clock decides when booking opens, not the phone's
  const skew = useMemo(() => Date.parse(s.now) - Date.now(), [s.now])
  const [now, setNow] = useState(() => Date.now() + skew)
  const [editing, setEditing] = useState(false)
  useEffect(() => { const t = setInterval(() => setNow(Date.now() + skew), 1000); return () => clearInterval(t) }, [skew])

  // Only people waiting on something ask again, once a minute at random offsets, never everyone together.
  const waiting = s.bookings.some((b) => ['held', 'review', 'waitlist'].includes(b.status))
  useEffect(() => {
    const again = () => { if (!document.hidden) void reload() }
    const t = waiting ? setInterval(again, 60_000 + Math.random() * 20_000) : 0
    document.addEventListener('visibilitychange', again)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', again) }
  }, [waiting, reload])

  if (!s.profile || editing) return <Profile s={s} done={async () => { await reload(); setEditing(false) }} />
  return (
    <>
      <section className="who">
        <p>Booking as <strong>{s.profile.name}</strong>, {s.profile.roll} <button className="link" onClick={() => setEditing(true)}>Edit</button></p>
        {s.admin && <p><a className="link" href="#/desk">Open the MART desk</a></p>}
      </section>
      <section className="events">
        {s.events.map((e) => {
          const mine = s.bookings.filter((b) => b.event === e.id)
          return <Event key={e.id} e={e} b={mine.find((b) => LIVE.includes(b.status)) ?? mine[0]} s={s} now={now} reload={reload} />
        })}
        {!s.events.length && <p>No events are set up yet.</p>}
      </section>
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

function Event({ e, b, s, now, reload }: { e: MelaEvent; b?: Booking; s: State; now: number; reload: () => Promise<void> }) {
  const [busy, setBusy] = useState(0), [err, setErr] = useState('')
  const live = b && LIVE.includes(b.status) && !(b.status === 'held' && Date.parse(b.hold_until!) <= now)
  const opens = e.opens_at ? Date.parse(e.opens_at) : Infinity
  const open = now >= opens && !(e.closes_at && now >= Date.parse(e.closes_at))

  async function run(id: number, job: () => Promise<unknown>) {
    setBusy(id); setErr('')
    try { await job(); await reload() } catch (x) { setErr((x as Error).message) } finally { setBusy(0) }
  }

  return (
    <article className="ev">
      <h2>{e.name}</h2>
      <p className="ev__price">{e.price ? `₹${e.price}` : 'Free'}</p>
      <div className="ev__body">
        {live ? <Mine b={b} e={e} s={s} now={now} busy={!!busy} run={(job) => run(-1, job)} /> : (
          <>
            {b?.status === 'rejected' && <p className="note">MART could not match your last payment, so that seat was released. If you did pay, show MART your payment.</p>}
            {(b?.status === 'expired' || b?.status === 'held') && <p className="note">Your time to pay ran out, so that seat was released.</p>}
            {open ? (
              <>
                <p>Tap a slot to take a seat.{e.price > 0 && ' You then get a few minutes to pay.'}</p>
                <div className="slots">
                  {e.slots.map((t) => (
                    <button key={t.id} className="slot" disabled={!!busy} onClick={() => void run(t.id, () => rpc('claim', { p_slot: t.id }, 4))}>
                      <strong>{t.label}</strong>
                      <span>{busy === t.id ? 'Booking…' : t.left > 0 ? `${t.left} left` : 'Full, join waitlist'}</span>
                    </button>
                  ))}
                </div>
              </>
            ) : <p>{opens === Infinity ? 'Opening time to be announced.' : now < opens ? <>Opens {when(e.opens_at!)}{opens - now < 3_600_000 && <strong className="tick"> in {mmss(opens - now)}</strong>}</> : 'Booking has closed.'}</p>}
          </>
        )}
        {err && <p role="alert">{err}</p>}
      </div>
    </article>
  )
}

function Mine({ b, e, s, now, busy, run }: { b: Booking; e: MelaEvent; s: State; now: number; busy: boolean; run: (job: () => Promise<unknown>) => Promise<void> }) {
  const slot = e.slots.find((t) => t.id === b.slot)?.label
  const [sure, setSure] = useState(false)
  const quit = (label: string) => sure
    ? <p className="row"><button className="btn btn--ghost" disabled={busy} onClick={() => void run(() => rpc('cancel_booking', { p_booking: b.id }))}>Yes, {label.toLowerCase()}</button><button className="link" onClick={() => setSure(false)}>Keep it</button></p>
    : <p><button className="link" onClick={() => setSure(true)}>{label}</button></p>

  if (b.status === 'waitlist') return (
    <><p className="big">{slot}: you are on the waitlist, {b.ahead ? `with ${b.ahead} ahead of you` : 'next in line'}.</p>
      <p>If a seat opens, it becomes yours automatically. Check back here.</p>{quit('Leave the waitlist')}</>
  )
  if (b.status === 'review') return <p className="big">{slot}: seat kept. MART is checking your payment, and your pass appears here after that.</p>
  if (b.status === 'held') return (
    <><p className="big">{slot} is yours. Pay ₹{b.amount} within <strong className="tick">{mmssLong(Date.parse(b.hold_until!) - now)}</strong>.</p>
      <Pay b={b} s={s} busy={busy} run={run} />{quit('Give up this seat')}</>
  )
  return (
    <div className="pass">
      <Qr text={`${location.origin}${location.pathname}#/desk?c=${b.code}`} label={`Pass code ${b.code}`} />
      <div>
        <p className="big">{slot}: you are in.</p>
        <p className="pass__code">{b.code}</p>
        <p>{b.checked_in ? 'Used at the event.' : 'Show this at the event.'}</p>
        {!b.checked_in && b.amount === 0 && quit('Cancel my seat')}
      </div>
    </div>
  )
}
const mmssLong = (ms: number) => (ms > 3_600_000 ? `${Math.floor(ms / 3_600_000)}h ${Math.floor((ms % 3_600_000) / 60_000)}m` : mmss(ms))

function Pay({ b, s, busy, run }: { b: Booking; s: State; busy: boolean; run: (job: () => Promise<unknown>) => Promise<void> }) {
  const link = s.upi.id && `upi://pay?${new URLSearchParams({ pa: s.upi.id, pn: s.upi.name ?? 'MART MDI', am: String(b.amount), cu: 'INR', tn: `Mela ${b.code}` }).toString().replace(/\+/g, '%20')}`
  return (
    <>
      {link ? (
        <div className="pass">
          <Qr text={link} label="UPI payment QR code" />
          <div><p><a className="btn" href={link}>Pay in a UPI app</a></p><p>Or scan the code from another phone. Pays {s.upi.name}, {s.upi.id}.</p></div>
        </div>
      ) : <p className="note">MART's UPI ID is not set yet. For the demo, enter any 12 digits and any picture.</p>}
      <form className="form" onSubmit={(ev) => {
        ev.preventDefault()
        const f = new FormData(ev.currentTarget)
        void run(async () => {
          const utr = String(f.get('utr')).replace(/\D/g, '')
          if (utr.length !== 12) throw new Error('The UPI reference is 12 digits. Find it in your payment app.') // before uploading anything
          await rpc('submit_payment', { p_booking: b.id, p_utr: utr, p_screenshot: await uploadShot(f.get('shot') as File) })
        })
      }}>
        <label>UPI reference (12 digits)<input name="utr" inputMode="numeric" autoComplete="off" required /></label>
        <label>Payment screenshot<input name="shot" type="file" accept="image/*" required /></label>
        <button className="btn" disabled={busy}>{busy ? 'Sending…' : 'I have paid'}</button>
      </form>
    </>
  )
}

function Qr({ text, label }: { text: string; label: string }) {
  const { d, n } = useMemo(() => {
    const q = qrcode(0, 'M'); q.addData(text); q.make()
    const n = q.getModuleCount(); let d = ''
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`
    return { d, n }
  }, [text])
  return <svg className="qr" viewBox={`-3 -3 ${n + 6} ${n + 6}`} role="img" aria-label={label} shapeRendering="crispEdges"><path fill="#fff" d={`M-3-3h${n + 6}v${n + 6}h-${n + 6}z`} /><path fill="#000" d={d} /></svg>
}
