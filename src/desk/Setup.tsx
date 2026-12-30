import { useEffect, useState } from 'react'
import { rpc, when, type DeskEvent } from '../booking/api'
import { Sure, type P } from './shared'

// datetime-local has no zone; MART works in IST whatever the laptop says
const toIst = (iso: string | null) => (iso ? new Date(Date.parse(iso) + 19_800_000).toISOString().slice(0, 16) : '')
const fromIst = (v: FormDataEntryValue | null) => (v ? `${v}:00+05:30` : null)
export function Events({ d, run, busy }: P) {
  const used = (id: number) => d.bookings.filter((b) => b.slot_id === id && ['held', 'review', 'confirmed'].includes(b.status)).length
  const queue = (id: number) => d.bookings.filter((b) => b.slot_id === id && b.status === 'waitlist').length
  return (
    <>
      <p>Leave the opening time empty to keep an event locked. Times are IST. Slot start times show only to signed-in students, who get a reminder 30 minutes before.</p>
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
                  void run('admin_save_slot', { p_event: e.id, p_id: t?.id ?? null, p_label: f.get('label'), p_capacity: Number(f.get('cap')), p_starts: fromIst(f.get('starts')) }).then((ok) => { if (ok && !t) form.reset() })
                }}>
                  <label>{t ? 'Slot' : 'New slot'}<input name="label" required defaultValue={t?.label} /></label>
                  <label>Seats<input name="cap" type="number" min={0} required defaultValue={t?.capacity} /></label>
                  <label>Starts (IST)<input name="starts" type="datetime-local" defaultValue={toIst(t?.starts_at ?? null)} /></label>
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

export function Upi({ run, busy }: Pick<P, 'run' | 'busy'>) {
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

export function Testers({ d, run, busy }: P) {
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

export function Team({ d, run, busy, me }: P & { me: string }) {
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
