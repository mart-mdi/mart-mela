import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { rpc, shotUrl, when, type DeskEvent, type DeskState, type Row } from '../booking/api'
import { Gate } from '../booking/Gate'

const VIEWS = ['Check in', 'Payments', 'Bookings', 'Events', 'UPI', 'Testers', 'Team'] as const
const CREW: readonly string[] = ['Check in', 'Payments', 'Bookings'] // the database refuses crew the rest as well
type View = (typeof VIEWS)[number]
const STATUS: Record<Row['status'], string> = { held: 'Paying', review: 'Check payment', confirmed: 'Confirmed', waitlist: 'Waitlist', cancelled: 'Cancelled', expired: 'Ran out of time', rejected: 'Payment refused' }

export default function Desk() {
  return <Gate title="MART desk">{(s, email) => (s.admin ? <Inside lead={s.lead} me={email} /> : <section><p>This account is not on the MART desk list. <a className="link" href="#/book">Go to booking</a></p></section>)}</Gate>
}

function Inside({ lead, me }: { lead: boolean; me: string }) {
  const [d, setD] = useState<DeskState>(), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const [view, setView] = useState<View>('Check in')
  const load = useCallback(async () => { try { setD(await rpc<DeskState>('admin_state', {}, 3)) } catch (e) { setErr((e as Error).message) } }, [])
  // a scanned pass opens straight to check-in, which needs none of this: load it when another view is opened
  useEffect(() => { if (!d && (view !== 'Check in' || !location.hash.includes('?c='))) void load() }, [d, view, load])
  const run = async (fn: string, args: Record<string, unknown>) => {
    setBusy(true); setErr('')
    try { await rpc(fn, args); await load(); return true } catch (e) { setErr((e as Error).message); return false } finally { setBusy(false) }
  }
  const due = d?.bookings.filter((b) => b.status === 'review') ?? []
  const where = (b: Row) => { const e = d?.events.find((x) => x.id === b.event_id); return `${e?.name}, ${e?.slots.find((t) => t.id === b.slot_id)?.label}` }
  return (
    <section>
      <nav className="views" aria-label="Desk">
        {VIEWS.filter((v) => lead || CREW.includes(v)).map((v) => <button key={v} aria-pressed={v === view} onClick={() => { setErr(''); setView(v) }}>{v}{v === 'Payments' && due.length > 0 && ` (${due.length})`}</button>)}
        <button onClick={() => void load()}>Refresh</button>
      </nav>
      {err && <p role="alert">{err}</p>}
      {view === 'Check in' ? <CheckIn /> : !d ? !err && <p role="status">Loading…</p> : <Views view={view} me={me} d={d} run={run} busy={busy} where={where} due={due} />}
    </section>
  )
}
function Views({ view, due, me, ...p }: P & { view: View; due: Row[]; me: string }) {
  return (
    <>
      {view === 'Payments' && <Payments {...p} due={due} />}
      {view === 'Bookings' && <Bookings {...p} />}
      {view === 'Events' && <Events {...p} />}
      {view === 'UPI' && <Upi run={p.run} busy={p.busy} />}
      {view === 'Testers' && <Testers {...p} />}
      {view === 'Team' && <Team {...p} me={me} />}
    </>
  )
}
interface P { d: DeskState; run: (fn: string, args: Record<string, unknown>) => Promise<boolean>; busy: boolean; where: (b: Row) => string }

interface Checked { ok: boolean; status: Row['status']; name: string; roll: string; event: string; slot: string; checked_in_at: string | null }
function CheckIn() {
  // a scanned pass opens #/desk?c=CODE; the volunteer still taps, so opening the link alone uses nothing up
  const [code, setCode] = useState(() => new URLSearchParams(location.hash.split('?')[1]).get('c') ?? '')
  const [r, setR] = useState<Checked>(), [err, setErr] = useState('')
  async function go(ev: FormEvent) {
    ev.preventDefault(); setErr(''); setR(undefined)
    try { setR(await rpc<Checked>('admin_check_in', { p_code: code })); setCode('') } catch (e) { setErr((e as Error).message) }
  }
  return (
    <>
      <p>Scan the pass with your phone camera and open the link, or type the 8-letter code.</p>
      <form className="form" onSubmit={(e) => void go(e)}>
        <label>Pass code<input className="code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={8} autoComplete="off" required /></label>
        <button className="btn">Check in</button>
      </form>
      {err && <p role="alert">{err}</p>}
      {r && <p role="status" className={r.ok ? 'verdict verdict--ok' : 'verdict verdict--no'}>
        <strong>{r.ok ? 'Let them in' : r.checked_in_at ? 'Already used' : 'Do not let in'}</strong>
        {r.name}, {r.roll}. {r.event}, {r.slot}. {!r.ok && (r.checked_in_at ? `Checked in ${when(r.checked_in_at)}.` : `Status: ${STATUS[r.status]}.`)}
      </p>}
    </>
  )
}

function Payments({ due, run, busy, where }: P & { due: Row[] }) {
  if (!due.length) return <p>No payments to check.</p>
  return (
    <ul className="rows">
      {due.map((b) => (
        <li key={b.id}>
          <p><strong>{b.name}</strong>, {b.roll_no}<br />{where(b)}<br />₹{b.amount}, UPI reference {b.utr}</p>
          <p className="row">
            <Shot path={b.screenshot!} />
            <button className="btn" disabled={busy} onClick={() => void run('admin_decide', { p_booking: b.id, p_status: 'confirmed' })}>Money received</button>
            <Sure label="Refuse" ask="Refuse and release the seat" disabled={busy} go={() => run('admin_decide', { p_booking: b.id, p_status: 'rejected' })} />
          </p>
        </li>
      ))}
    </ul>
  )
}
function Shot({ path }: { path: string }) {
  const [url, setUrl] = useState(''), [err, setErr] = useState('')
  if (url) return <img className="proof" src={url} alt="Payment screenshot" />
  return <button className="btn btn--ghost" onClick={() => void shotUrl(path).then(setUrl).catch((e: Error) => setErr(e.message))}>{err || 'See screenshot'}</button>
}
function Sure({ label, ask, go, disabled }: { label: string; ask: string; go: () => Promise<unknown>; disabled: boolean }) {
  const [on, setOn] = useState(false)
  return on
    ? <><button className="btn btn--ghost" disabled={disabled} onClick={() => void go()}>{ask}</button><button className="link" onClick={() => setOn(false)}>Keep</button></>
    : <button className="link" onClick={() => setOn(true)}>{label}</button>
}

const cell = (v: unknown) => { let t = String(v ?? ''); if (/^[=+\-@\t\r]/.test(t)) t = `'${t}`; return `"${t.replace(/"/g, '""')}"` } // no formulas from student input
function Bookings({ d, run, busy, where }: P) {
  const [ev, setEv] = useState(''), [q, setQ] = useState(''), [all, setAll] = useState(false)
  const rows = d.bookings.filter((b) => (!ev || b.event_id === ev) && (all || ['held', 'review', 'confirmed', 'waitlist'].includes(b.status)) && `${b.name} ${b.roll_no} ${b.code}`.toLowerCase().includes(q.toLowerCase()))
  function csv() {
    const head = ['Event', 'Slot', 'Status', 'Name', 'Roll no', 'Phone', 'Email', 'Amount', 'UPI reference', 'Pass code', 'Checked in', 'Checked in by', 'Payment decided by', 'Booked at', 'Added by']
    const lines = rows.map((b) => { const e = d.events.find((x) => x.id === b.event_id); return [e?.name, e?.slots.find((t) => t.id === b.slot_id)?.label, STATUS[b.status], b.name, b.roll_no, b.phone, b.email, b.amount, b.utr, b.code, b.checked_in_at && when(b.checked_in_at), b.checked_in_by, b.decided_by, when(b.created_at), b.added_by].map(cell).join(',') })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([`\ufeff${[head.map(cell).join(','), ...lines].join('\r\n')}`], { type: 'text/csv' }))
    a.download = `mart-mela-${ev || 'all'}.csv`; a.click(); URL.revokeObjectURL(a.href)
  }
  return (
    <>
      <div className="form form--row">
        <label>Event<select value={ev} onChange={(e) => setEv(e.target.value)}><option value="">All events</option>{d.events.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select></label>
        <label>Find<input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, roll no or code" /></label>
        <label className="check"><input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} />Show cancelled too</label>
        <button className="btn" onClick={csv}>Download sheet</button>
      </div>
      <p>{rows.length} {rows.length === 1 ? 'booking' : 'bookings'}</p>
      <ul className="rows">
        {rows.slice(0, 200).map((b) => (
          <li key={b.id}><p><strong>{b.name}</strong>, {b.roll_no}<br />{where(b)}<br />{STATUS[b.status]}{b.checked_in_at && `, checked in by ${b.checked_in_by}`}{b.added_by && ', added by MART'}. Code {b.code}</p>
            {['held', 'confirmed', 'waitlist'].includes(b.status) && <p className="row"><Sure label="Cancel" ask="Cancel this booking" disabled={busy} go={() => run('admin_decide', { p_booking: b.id, p_status: 'cancelled' })} /></p>}</li>
        ))}
      </ul>
      {rows.length > 200 && <p>Showing the first 200. Search, or download the sheet for all of them.</p>}
      <AddByHand d={d} run={run} busy={busy} where={where} />
      <FixRoll run={run} busy={busy} />
    </>
  )
}
function AddByHand({ d, run, busy }: P) {
  async function add(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    const form = ev.currentTarget, f = new FormData(form)
    if (await run('admin_add', { p_slot: Number(f.get('slot')), p_name: f.get('name'), p_roll: f.get('roll'), p_phone: f.get('phone') })) form.reset()
  }
  return (
    <>
      <h2>Add someone by hand</h2>
      <p>For alumni, or a student whose phone is dead. For alumni without a roll number, use their phone number.</p>
      <form className="form" onSubmit={(e) => void add(e)}>
        <label>Slot<select name="slot">{d.events.map((e) => <optgroup key={e.id} label={e.name}>{e.slots.map((t) => <option key={t.id} value={t.id}>{e.name}, {t.label}</option>)}</optgroup>)}</select></label>
        <label>Name<input name="name" required /></label>
        <label>Roll number<input name="roll" required maxLength={20} /></label>
        <label>Mobile number<input name="phone" type="tel" /></label>
        <button className="btn" disabled={busy}>Add to slot</button>
      </form>
    </>
  )
}

function FixRoll({ run, busy }: Pick<P, 'run' | 'busy'>) {
  const [msg, setMsg] = useState('')
  return (
    <>
      <h2>Correct a roll number</h2>
      <p>When someone typed theirs wrong, or used another student's. Their bookings move with them.</p>
      <form className="form" onSubmit={(ev) => {
        ev.preventDefault()
        const form = ev.currentTarget, f = new FormData(form)
        setMsg('')
        void run('admin_fix_roll', { p_old: f.get('old'), p_new: f.get('new') }).then((ok) => { if (ok) { form.reset(); setMsg('Corrected.') } })
      }}>
        <label>Roll number they entered<input name="old" required maxLength={20} /></label>
        <label>Correct roll number<input name="new" required minLength={2} maxLength={20} /></label>
        <button className="btn" disabled={busy}>Correct it</button>
        {msg && <p role="status">{msg}</p>}
      </form>
    </>
  )
}

// datetime-local has no zone; MART works in IST whatever the laptop says
const toIst = (iso: string | null) => (iso ? new Date(Date.parse(iso) + 19_800_000).toISOString().slice(0, 16) : '')
const fromIst = (v: FormDataEntryValue | null) => (v ? `${v}:00+05:30` : null)
function Events({ d, run, busy }: P) {
  const used = (id: number) => d.bookings.filter((b) => b.slot_id === id && ['held', 'review', 'confirmed'].includes(b.status)).length
  const queue = (id: number) => d.bookings.filter((b) => b.slot_id === id && b.status === 'waitlist').length
  return (
    <>
      <p>Leave the opening time empty to keep an event locked. Times are IST.</p>
      {d.events.map((e) => (
        <details key={e.id} className="edit">
          <summary>{e.name}<span>{e.opens_at ? `Opens ${when(e.opens_at)}` : 'Locked'}</span></summary>
          <EventForm e={e} run={run} busy={busy} />
          <ul className="rows">
            {[...e.slots, undefined].map((t) => (
              <li key={t?.id ?? 'new'}>
                <form className="form form--row" onSubmit={(ev) => {
                  ev.preventDefault()
                  const form = ev.currentTarget, f = new FormData(form)
                  void run('admin_save_slot', { p_event: e.id, p_id: t?.id ?? null, p_label: f.get('label'), p_capacity: Number(f.get('cap')) }).then((ok) => { if (ok && !t) form.reset() })
                }}>
                  <label>{t ? 'Slot' : 'New slot'}<input name="label" required defaultValue={t?.label} /></label>
                  <label>Seats<input name="cap" type="number" min={0} required defaultValue={t?.capacity} /></label>
                  <button className="btn btn--ghost" disabled={busy}>{t ? 'Save' : 'Add slot'}</button>
                  {t && <p>{used(t.id)} taken, {queue(t.id)} waiting</p>}
                </form>
                {t && <p className="row"><Sure label="Remove slot" ask="Remove this slot" disabled={busy} go={() => run('admin_remove_slot', { p_id: t.id })} /></p>}
              </li>
            ))}
          </ul>
          <p className="row"><Sure label="Remove event" ask={`Remove ${e.name} and its slots`} disabled={busy} go={() => run('admin_remove_event', { p_id: e.id })} /></p>
        </details>
      ))}
      <details className="edit"><summary>Add an event</summary><EventForm run={run} busy={busy} /></details>
    </>
  )
}
function EventForm({ e, run, busy }: { e?: DeskEvent; run: P['run']; busy: boolean }) {
  return (
    <form className="form form--row" onSubmit={(ev) => {
      ev.preventDefault()
      const form = ev.currentTarget, f = new FormData(form), name = String(f.get('name')).trim()
      void run('admin_save_event', { p: { is_new: !e, promote_minutes: Number(f.get('promote')), id: e?.id ?? name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), name, price: Number(f.get('price')), opens_at: fromIst(f.get('opens')), closes_at: fromIst(f.get('closes')), hold_minutes: Number(f.get('hold')) } })
        .then((ok) => { if (ok && !e) form.reset() })
    }}>
      <label>Name<input name="name" required defaultValue={e?.name} /></label>
      <label>Price in ₹ (0 is free)<input name="price" type="number" min={0} required defaultValue={e?.price ?? 0} /></label>
      <label>Opens<input name="opens" type="datetime-local" defaultValue={toIst(e?.opens_at ?? null)} /></label>
      <label>Closes<input name="closes" type="datetime-local" defaultValue={toIst(e?.closes_at ?? null)} /></label>
      <label>Minutes to pay<input name="hold" type="number" min={1} max={1440} required defaultValue={e?.hold_minutes ?? 15} /></label>
      <label>Minutes to pay after the waitlist<input name="promote" type="number" min={1} max={10080} required defaultValue={e?.promote_minutes ?? 720} /></label>
      <button className="btn" disabled={busy}>{e ? 'Save event' : 'Add event'}</button>
    </form>
  )
}

function Upi({ run, busy }: Pick<P, 'run' | 'busy'>) {
  const [upi, setUpi] = useState<{ id: string | null; name: string | null }>(), [msg, setMsg] = useState('')
  useEffect(() => { rpc<{ id: string | null; name: string | null }>('admin_payment', {}, 3).then(setUpi).catch((e: Error) => setMsg(e.message)) }, [])
  if (!upi) return <p role="status">{msg || 'Loading…'}</p>
  return (
    <>
      <p>Everyone booking a paid event pays this account. A change applies to the next person who opens the payment screen.</p>
      <form className="form" onSubmit={(ev) => {
        ev.preventDefault()
        const f = new FormData(ev.currentTarget)
        setMsg('')
        void run('admin_save_payment', { p_upi: f.get('upi'), p_name: f.get('name') }).then((ok) => { if (ok) setMsg('Saved.') })
      }}>
        <label>UPI ID<input name="upi" required autoCapitalize="none" autoComplete="off" defaultValue={upi.id ?? ''} /></label>
        <label>Name shown to students<input name="name" required defaultValue={upi.name ?? ''} /></label>
        <button className="btn" disabled={busy}>Save</button>
        {msg && <p role="status">{msg}</p>}
      </form>
    </>
  )
}

function Testers({ d, run, busy }: P) {
  return (
    <>
      <p>{d.open_to_all ? 'Booking is open to every @mdi.ac.in account.' : 'Only these accounts, and the desk, can see booking.'}</p>
      <form className="form form--row" onSubmit={(ev) => {
        ev.preventDefault()
        const form = ev.currentTarget
        void run('admin_tester', { p_email: new FormData(form).get('email'), p_add: true }).then((ok) => { if (ok) form.reset() })
      }}>
        <label>Google account<input name="email" type="email" required placeholder="name@mdi.ac.in" /></label>
        <button className="btn" disabled={busy}>Add tester</button>
      </form>
      <ul className="rows">{d.testers.map((t) => <li key={t}><p>{t}</p><p className="row"><Sure label="Remove" ask="Remove this tester" disabled={busy} go={() => run('admin_tester', { p_email: t, p_add: false })} /></p></li>)}</ul>
    </>
  )
}

function Team({ d, run, busy, me }: P & { me: string }) {
  return (
    <>
      <p><strong>Crew</strong> check passes, payments and bookings. <strong>Leads</strong> can also change events, the UPI ID, testers and this list.</p>
      <form className="form form--row" onSubmit={(ev) => {
        ev.preventDefault()
        const form = ev.currentTarget, f = new FormData(form)
        void run('admin_team', { p_email: f.get('email'), p_role: f.get('role') }).then((ok) => { if (ok) form.reset() })
      }}>
        <label>Google account<input name="email" type="email" required placeholder="name@mdi.ac.in" /></label>
        <label>Access<select name="role"><option value="crew">Crew</option><option value="lead">Lead</option></select></label>
        <button className="btn" disabled={busy}>Add to desk</button>
      </form>
      <ul className="rows">{d.team.map((t) => (
        <li key={t.email}>
          <p>{t.email}<br />{t.lead ? 'Lead' : 'Crew'}{t.email === me.toLowerCase() && ', you'}</p>
          {t.email !== me.toLowerCase() && <p className="row">
            <Sure label={t.lead ? 'Make crew' : 'Make lead'} ask={t.lead ? 'Move them to crew' : 'Give them full control'} disabled={busy} go={() => run('admin_team', { p_email: t.email, p_role: t.lead ? 'crew' : 'lead' })} />
            <Sure label="Remove" ask="Remove from the desk" disabled={busy} go={() => run('admin_team', { p_email: t.email, p_role: null })} />
          </p>}
        </li>
      ))}</ul>
    </>
  )
}
