import type { FormEvent } from 'react'
import { when, type Job, type Today } from '../booking/api'
import { many, Sure, type P } from './shared'

// A starting point for MART to change, offered only while the list is empty.
const START = [
  { title: 'Check power and extension boards at every stall' },
  { title: 'Put up the UPI QR code at each paid stall' },
  { title: 'Name one person for each paid event, with the desk open on their phone' },
  { title: 'Test all vests and blasters', place: 'Laser Tag' },
  { title: 'Check masks, markers and paint', place: 'Paintball' },
  { title: 'Charge headsets and controllers', place: 'VR Games' },
  { title: 'Sound and light check', place: 'Stage' },
  { title: 'First aid kit at the MART desk' },
  { title: 'Drinking water for crew and performers' },
  { title: 'Name the clean-up crew' },
]

export function Jobs({ t, run, busy, lead, me }: Pick<P, 'run' | 'busy'> & { t: Today; lead: boolean; me: string }) {
  const open = t.jobs.filter((j) => !j.done_at), done = t.jobs.filter((j) => j.done_at)
  function add(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    const form = ev.currentTarget, f = new FormData(form)
    void run('jobs_add', { p: [{ title: f.get('title'), place: f.get('place'), owner: f.get('owner'), urgent: f.get('urgent') === 'on' }] }).then((ok) => { if (ok) form.reset() })
  }
  const row = (j: Job) => (
    <li key={j.id}>
      <label className="job"><input type="checkbox" checked={!!j.done_at} disabled={busy} onChange={(e) => void run('job_done', { p_id: j.id, p_done: e.target.checked })} />
        <span><strong>{j.title}</strong>{j.urgent && !j.done_at && <em className="tag tag--review">Urgent</em>}
          <small>{[j.place, j.owner, j.done_at && `done by ${j.done_by}, ${when(j.done_at)}`].filter(Boolean).join(' · ')}</small></span></label>
      {(lead || j.created_by === me.toLowerCase()) && <Sure label="Remove" ask="Remove this job" disabled={busy} go={() => run('job_remove', { p_id: j.id })} />}
    </li>
  )
  return (
    <>
      <form className="form form--row" onSubmit={add}>
        <label>What needs doing<input name="title" required minLength={2} maxLength={200} placeholder="Swap the batteries in two vests" /></label>
        <label>Where<input name="place" list="places" maxLength={80} /></label>
        <label>Who<input name="owner" maxLength={80} /></label>
        <label className="check"><input name="urgent" type="checkbox" />Urgent</label>
        <button className="btn" disabled={busy}>Add job</button>
        <datalist id="places">{[...t.events.map((e) => e.name), 'Stage', 'MART desk', 'Food stalls'].map((n) => <option key={n} value={n} />)}</datalist>
      </form>
      {!t.jobs.length && <p>Everyone on the desk shares this list. Add a job, or report a problem as an urgent one.</p>}
      {!t.jobs.length && lead && <p><button className="btn btn--ghost" disabled={busy} onClick={() => void run('jobs_add', { p: START })}>Start with a suggested list</button></p>}
      {t.jobs.length > 0 && <p className="hq__sum"><strong>{many(open.length, 'job')} left</strong>, {done.length} done</p>}
      <ul className="rows">{open.map(row)}</ul>
      {done.length > 0 && <details className="edit"><summary>Done<span>{done.length}</span></summary><ul className="rows">{done.map(row)}</ul></details>}
    </>
  )
}
