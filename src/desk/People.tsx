import { useState, type FormEvent } from 'react'
import { when } from '../booking/api'
import { many, STATUS, Sure, type P } from './shared'

const cell = (v: unknown) => { let t = String(v ?? ''); if (/^[=+\-@\t\r]/.test(t)) t = `'${t}`; return `"${t.replace(/"/g, '""')}"` } // no formulas from student input
const LIVE = ['held', 'review', 'confirmed', 'waitlist']

/** Everyone who booked. With a slot picked it is that slot's register: who is here, who is missing. */
export function People({ d, run, busy, where, event, slot }: P & { event: string; slot: string }) {
  const [at, setAt] = useState(slot ? `s${slot}` : event ? `e${event}` : ''), [q, setQ] = useState(''), [show, setShow] = useState('live')
  const ev = at[0] === 'e' ? at.slice(1) : '', sl = at[0] === 's' ? Number(at.slice(1)) : 0
  const inPlace = d.bookings.filter((b) => (!ev || b.event_id === ev) && (!sl || b.slot_id === sl))
  const sure = inPlace.filter((b) => b.status === 'confirmed'), here = sure.filter((b) => b.checked_in_at)
  const find = q.trim().toLowerCase()
  const rows = inPlace.filter((b) => (show === 'all' || (show === 'missing' ? b.status === 'confirmed' && !b.checked_in_at : show === 'here' ? !!b.checked_in_at : LIVE.includes(b.status)))
    && `${b.name} ${b.roll_no} ${b.code} ${b.phone}`.toLowerCase().includes(find))
  function csv() {
    const head = ['Event', 'Slot', 'Status', 'Name', 'Roll no', 'Phone', 'Email', 'Amount', 'UPI reference', 'Pass code', 'Checked in', 'Checked in by', 'Payment decided by', 'Booked at', 'Added by']
    const lines = rows.map((b) => { const e = d.events.find((x) => x.id === b.event_id); return [e?.name, e?.slots.find((t) => t.id === b.slot_id)?.label, STATUS[b.status], b.name, b.roll_no, b.phone, b.email, b.amount, b.utr, b.code, b.checked_in_at && when(b.checked_in_at), b.checked_in_by, b.decided_by, when(b.created_at), b.added_by].map(cell).join(',') })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([`\ufeff${[head.map(cell).join(','), ...lines].join('\r\n')}`], { type: 'text/csv' }))
    a.download = `mart-mela-${ev || 'all'}.csv`; a.click(); URL.revokeObjectURL(a.href)
  }
  return (
    <>
      <div className="form form--row hq__filters">
        <label>Find someone<input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, roll no, phone or code" /></label>
        <label>Event or slot<select value={at} onChange={(e) => setAt(e.target.value)}><option value="">Everything</option>
          {d.events.map((e) => <optgroup key={e.id} label={e.name}><option value={`e${e.id}`}>{e.name}, all slots</option>{e.slots.map((t) => <option key={t.id} value={`s${t.id}`}>{e.name}, {t.label}</option>)}</optgroup>)}
        </select></label>
        <label>Show<select value={show} onChange={(e) => setShow(e.target.value)}><option value="live">Booked and waiting</option><option value="missing">Not here yet</option><option value="here">Checked in</option><option value="all">Cancelled too</option></select></label>
      </div>
      <p className="hq__sum"><strong>{many(rows.length, 'booking')}</strong>{at && sure.length > 0 && `. ${here.length} of ${sure.length} confirmed are here, ${sure.length - here.length} missing`}</p>
      <ul className="rows">
        {rows.slice(0, 200).map((b) => (
          <li key={b.id}>
            <p><strong>{b.name}</strong> {b.roll_no}<br />{where(b)}
              <span className={`tag tag--${b.checked_in_at ? 'here' : b.status}`}>{b.checked_in_at ? `Here since ${when(b.checked_in_at)}` : STATUS[b.status]}</span></p>
            <p className="row">
              {b.phone && <a className="link" href={`tel:${b.phone}`}>Call</a>}
              {b.status === 'confirmed' && (b.checked_in_at
                ? <Sure label="Undo check-in" ask="Mark as not here" disabled={busy} go={() => run('desk_undo_check_in', { p_booking: b.id })} />
                : <button className="btn" disabled={busy} onClick={() => void run('desk_check_in', { p_code: b.code, p_event: b.event_id })}>Check in</button>)}
              {['held', 'confirmed', 'waitlist'].includes(b.status) && !b.checked_in_at && <Sure label="Cancel" ask="Cancel this booking" disabled={busy} go={() => run('admin_decide', { p_booking: b.id, p_status: 'cancelled' })} />}
            </p>
          </li>
        ))}
      </ul>
      {!rows.length && <p>{d.bookings.length ? 'Nobody matches that.' : 'Bookings appear here as soon as the first student books.'}</p>}
      {rows.length > 200 && <p>Showing the first 200. Search, or download the sheet for all of them.</p>}
      <p className="row"><button className="btn btn--ghost" onClick={csv}>Download this list</button></p>
      <details className="edit"><summary>Add someone by hand</summary><AddByHand d={d} run={run} busy={busy} /></details>
      <details className="edit"><summary>Correct a roll number</summary><FixRoll run={run} busy={busy} /></details>
    </>
  )
}

function AddByHand({ d, run, busy }: Pick<P, 'd' | 'run' | 'busy'>) {
  async function add(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    const form = ev.currentTarget, f = new FormData(form)
    if (await run('admin_add', { p_slot: Number(f.get('slot')), p_name: f.get('name'), p_roll: f.get('roll'), p_phone: f.get('phone'), p_email: f.get('email') })) form.reset()
  }
  return (
    <>
      <p>For alumni, or a student whose phone is dead. For alumni without a roll number, use their phone number.</p>
      <form className="form" onSubmit={(e) => void add(e)}>
        <label>Slot<select name="slot">{d.events.map((e) => <optgroup key={e.id} label={e.name}>{e.slots.map((t) => <option key={t.id} value={t.id}>{e.name}, {t.label}</option>)}</optgroup>)}</select></label>
        <label>Name<input name="name" required /></label>
        <label>Roll number<input name="roll" required maxLength={20} /></label>
        <label>Mobile number<input name="phone" type="tel" /></label>
        <label>MDI email<input name="email" type="email" /><small>With this, the pass shows on their phone when they sign in.</small></label>
        <button className="btn" disabled={busy}>Add to slot</button>
      </form>
    </>
  )
}

function FixRoll({ run, busy }: Pick<P, 'run' | 'busy'>) {
  const [msg, setMsg] = useState('')
  return (
    <>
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
