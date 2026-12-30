import { useEffect, useRef, useState } from 'react'
import { rpc, uploadShot, when, type Booking, type State } from './api'
import { savePicture } from './picture'
import { passLink, Qr } from './Qr'
import { kept, lastSeen, markSeen, placeOf, type SavedPass } from './saved'

type Job = (job: () => Promise<unknown>) => Promise<void>
const LIVE = ['held', 'review', 'confirmed', 'waitlist']
export const mmss = (ms: number) => { const t = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}` }
export const left = (ms: number) => (ms > 3_600_000 ? `${Math.floor(ms / 3_600_000)}h ${Math.floor((ms % 3_600_000) / 60_000)}m` : mmss(ms))

/** A hold whose time is up is over, even before the server's next sweep says so. */
export const statusNow = (b: Booking, now: number) => (b.status === 'held' && Date.parse(b.hold_until!) <= now ? 'expired' : b.status)

/** Everything a student has, most pressing first: pay, passes, waiting, then what is over. */
export function Passes({ s, now, reload }: { s: State; now: number; reload: () => Promise<void> }) {
  const [busy, setBusy] = useState(false), [err, setErr] = useState(''), [open, setOpen] = useState<string>()
  const before = useRef(lastSeen())
  useEffect(() => markSeen(s.bookings), [s.bookings])
  const run: Job = async (job) => {
    setBusy(true); setErr('')
    try { await job(); await reload() } catch (e) { setErr((e as Error).message) } finally { setBusy(false) }
  }
  const of = (...st: string[]) => s.bookings.filter((b) => st.includes(statusNow(b, now)))
  const pay = of('held').sort((a, b) => Date.parse(a.hold_until!) - Date.parse(b.hold_until!))
  const order = (b: Booking) => s.events.findIndex((e) => e.id === b.event)
  const passes = of('confirmed').sort((a, b) => Number(a.checked_in) - Number(b.checked_in) || order(a) - order(b))
  // only the latest word on an event, and only if nothing newer took its place
  const over = of('rejected', 'expired', 'cancelled').filter((b, i, all) => all.findIndex((x) => x.event === b.event) === i && !s.bookings.some((x) => x.event === b.event && LIVE.includes(statusNow(x, now))))
  // came off the waitlist, got approved, or was not there last time
  const fresh = (b: Booking) => { const was = before.current[b.id]; return was ? ['held', 'review', 'waitlist'].includes(was) && was !== b.status : b.status === 'confirmed' && Object.keys(before.current).length > 0 }
  const saved: SavedPass[] = passes.map((b) => ({ id: b.id, code: b.code, used: b.checked_in, ...placeOf(s, b) }))

  return (
    <div className="mine">
      {err && <p role="alert">{err}</p>}
      {pay.map((b) => {
        const p = placeOf(s, b), ms = Date.parse(b.hold_until!) - now
        return (
          <article key={b.id} className="due">
            <h2>Pay ₹{b.amount} for {p.event}</h2>
            <p className="big">{fresh(b) && 'A seat opened up for you. '}{p.slot} is yours for another <strong className="tick">{left(ms)}</strong>.</p>
            <Pay b={b} s={s} busy={busy} run={run} />
            <Quit label="Give up this seat" b={b} busy={busy} run={run} />
          </article>
        )
      })}
      {passes.length > 0 && <ul className="tix">
        {passes.map((b, i) => (
          <li key={b.id}><Ticket p={saved[i]} fresh={fresh(b)} open={() => setOpen(b.id)} />
            {!b.checked_in && b.amount === 0 && !b.by_mart && <Quit label="Cancel my seat" b={b} busy={busy} run={run} />}</li>
        ))}
      </ul>}
      {of('review').map((b) => { const p = placeOf(s, b); return <article key={b.id} className="wait"><h2>{p.event}</h2><p>{p.slot}. Your seat is kept while MART checks your payment. The pass appears here after that.</p></article> })}
      {of('waitlist').map((b) => { const p = placeOf(s, b); return (
        <article key={b.id} className="wait"><h2>{p.event}</h2><p>{p.slot}. You are on the waitlist, {b.ahead ? `with ${b.ahead} ahead of you` : 'next in line'}. If a seat opens it becomes yours, so check back here.</p><Quit label="Leave the waitlist" b={b} busy={busy} run={run} /></article>) })}
      {over.map((b) => { const p = placeOf(s, b); return (
        <article key={b.id} className="wait wait--over"><h2>{p.event}</h2>
          <p>{p.slot}. {b.status === 'rejected' ? 'MART could not match your payment, so the seat was released. If you did pay, show MART your payment.'
            : b.status === 'cancelled' ? 'MART cancelled this booking. Ask at the MART desk if you did not expect that.' : 'Your time to pay ran out, so the seat was released. If you did pay, show MART your payment.'}</p></article>) })}
      {!s.bookings.length && <p className="big">Nothing booked yet. Your passes appear here once you book.</p>}
      {open && <Viewer passes={saved} at={open} name={s.profile!.name} roll={s.profile!.roll} close={() => setOpen(undefined)} reload={reload} />}
    </div>
  )
}

/** The passes saved on this phone, while the network answers or when it does not. */
export function SavedPasses({ trying, retry }: { trying: boolean; retry: () => void }) {
  const [k] = useState(kept), [open, setOpen] = useState<string>()
  if (!k) return null
  return (
    <main id="main" tabIndex={-1} className="page desk">
      <header className="desk__head"><h1>My passes</h1>
        <p role="status" className="note">{trying ? 'Checking for changes…' : <>No connection, so these are the passes saved on this phone {when(k.at)}. They still work at the event. <button className="link" onClick={retry}>Try again</button></>}</p></header>
      <section><ul className="tix">{k.passes.map((p) => <li key={p.id}><Ticket p={p} open={() => setOpen(p.id)} /></li>)}</ul></section>
      {open && <Viewer passes={k.passes} at={open} name={k.name} roll={k.roll} close={() => setOpen(undefined)} />}
    </main>
  )
}

function Ticket({ p, fresh, open }: { p: SavedPass; fresh?: boolean; open: () => void }) {
  return (
    <button className={p.used ? 'tkt tkt--used' : 'tkt'} onClick={open}>
      <span className="tkt__main"><strong>{p.event}</strong><span>{p.slot}</span></span>
      <span className="tkt__stub">{p.used ? 'Used' : <><Qr text={passLink(p.code)} label="" /><span>Show</span></>}</span>
      {fresh && !p.used && <em>New</em>}
    </button>
  )
}

/** One pass filling the screen, for the door. Swipe to the next one. */
function Viewer({ passes, at, name, roll, close, reload }: { passes: SavedPass[]; at: string; name: string; roll: string; close: () => void; reload?: () => Promise<void> }) {
  const box = useRef<HTMLDialogElement>(null), strip = useRef<HTMLDivElement>(null), [err, setErr] = useState('')
  const first = useRef(at)
  useEffect(() => {
    const d = box.current!, before = document.activeElement as HTMLElement | null
    d.showModal()
    const i = passes.findIndex((p) => p.id === first.current)
    strip.current!.scrollTo({ left: i * strip.current!.clientWidth, behavior: 'instant' })
    let lock: WakeLockSentinel | undefined, gone = false // keep the screen lit in the queue
    void navigator.wakeLock?.request('screen').then((l) => { if (gone) void l.release(); else lock = l }).catch(() => {})
    return () => { gone = true; void lock?.release(); before?.focus() }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { // so it turns to "Used" soon after the scan
    if (!reload) return
    const t = setInterval(() => { if (!document.hidden) void reload() }, 10_000)
    return () => clearInterval(t)
  }, [reload])
  const step = (n: number) => strip.current!.scrollBy({ left: n * strip.current!.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  return (
    <dialog ref={box} className="show" aria-label="Your passes" onClose={close} onKeyDown={(e) => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1) }}>
      <div className="show__strip" ref={strip}>
        {passes.map((p, i) => (
          <article key={p.id} className={p.used ? 'show__pass show__pass--used' : 'show__pass'}>
            <header><h2>{p.event}</h2><p>{p.slot}</p></header>
            <div className="show__qr"><Qr text={passLink(p.code)} label={`Pass code ${p.code}`} />{p.used && <strong>Used</strong>}</div>
            <p className="show__code">{p.code}</p>
            <p>{name}, {roll}</p>
            {!p.used && <button className="link" onClick={() => { setErr(''); savePicture(p, name, roll).catch((e: Error) => setErr(e.message)) }}>Save as a picture</button>}
            {passes.length > 1 && <p className="show__n">{i + 1} of {passes.length} {i < passes.length - 1 && <button className="link" onClick={() => step(1)}>Next pass</button>}</p>}
          </article>
        ))}
      </div>
      {err && <p role="alert">{err}</p>}
      <button className="btn show__close" autoFocus onClick={() => box.current!.close()}>Close</button>
    </dialog>
  )
}

function Quit({ label, b, busy, run }: { label: string; b: Booking; busy: boolean; run: Job }) {
  const [sure, setSure] = useState(false)
  return sure
    ? <p className="row"><button className="btn btn--ghost" disabled={busy} onClick={() => void run(() => rpc('cancel_booking', { p_booking: b.id }))}>Yes, {label.toLowerCase()}</button><button className="link" onClick={() => setSure(false)}>Keep it</button></p>
    : <p><button className="link" onClick={() => setSure(true)}>{label}</button></p>
}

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
