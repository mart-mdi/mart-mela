import { CalendarCog, Ellipsis, IndianRupee, LayoutList, ListChecks, QrCode, ScanLine, UserCog, Users, UserSearch } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { rpc, type DeskState, type Row, type Today as T } from '../booking/api'
import { Gate } from '../booking/Gate'
import '../desk.css'
import { Jobs } from '../desk/Jobs'
import { Payments } from '../desk/Payments'
import { People } from '../desk/People'
import { Scan } from '../desk/Scan'
import { Events, Team, Testers, Upi } from '../desk/Setup'
import { Today } from '../desk/Today'

const DAY = [
  { v: 'today', name: 'Today', Icon: LayoutList }, { v: 'people', name: 'People', Icon: UserSearch }, { v: 'scan', name: 'Scan', Icon: ScanLine },
  { v: 'payments', name: 'Payments', Icon: IndianRupee }, { v: 'jobs', name: 'Jobs', Icon: ListChecks },
]
// The database refuses these to crew as well.
const LEAD = [
  { v: 'events', name: 'Events and slots', Icon: CalendarCog }, { v: 'upi', name: 'UPI account', Icon: QrCode },
  { v: 'testers', name: 'Testers', Icon: Users }, { v: 'team', name: 'Team', Icon: UserCog },
]
const NEEDS_ALL = ['people', 'payments', 'events', 'testers', 'team'] // everything else runs on the small desk_today()

const route = () => new URLSearchParams(location.hash.split('?')[1])

export default function Desk() {
  useEffect(() => {
    // lets crew add the desk, not the public site, to their home screen
    const l = Object.assign(document.createElement('link'), { rel: 'manifest', href: './desk.webmanifest' })
    document.head.append(l)
    return () => l.remove()
  }, [])
  return (
    <Gate title="MART desk" bare>
      {(s, email, _reload, leave) => s.admin ? <Shell lead={s.lead} me={email} leave={leave} />
        : <main id="main" tabIndex={-1} className="page desk"><section className="wall"><h1>MART desk</h1><p>{email} is not on the desk. A MART lead can add you under Team.</p><p className="row"><a className="btn" href="#/book">Go to booking</a><button className="link" onClick={() => void leave()}>Use another account</button></p></section></main>}
    </Gate>
  )
}

function Shell({ lead, me, leave }: { lead: boolean; me: string; leave: () => Promise<void> }) {
  const [at, setAt] = useState(route), [d, setD] = useState<DeskState>(), [t, setT] = useState<T>(), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const asked = at.get('v') ?? (at.has('c') ? 'scan' : 'today')
  const view = asked === 'more' || DAY.some((x) => x.v === asked) || (lead && LEAD.some((x) => x.v === asked)) ? asked : 'today'
  const all = NEEDS_ALL.includes(view)
  useEffect(() => {
    const on = () => { if (location.hash.startsWith('#/desk')) { setAt(route()); setErr(''); window.scrollTo(0, 0) } }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])

  const load = useCallback(async () => {
    try {
      const [now, full] = await Promise.all([rpc<T>('desk_today', {}, 3), all ? rpc<DeskState>('admin_state', {}, 3) : undefined])
      setT(now); if (full) setD(full)
    } catch (e) { setErr((e as Error).message) }
  }, [all])
  // the numbers refresh themselves twice a minute; the long list of people only when its screen opens or something changes
  useEffect(() => { void load() }, [load, view])
  const recount = useCallback(() => { rpc<T>('desk_today').then(setT).catch(() => {}) }, [])
  useEffect(() => {
    const again = () => { if (!document.hidden) recount() }
    const k = setInterval(again, 30_000)
    document.addEventListener('visibilitychange', again)
    return () => { clearInterval(k); document.removeEventListener('visibilitychange', again) }
  }, [recount])

  const run = async (fn: string, args: Record<string, unknown>) => {
    setBusy(true); setErr('')
    try { await rpc(fn, args); await load(); return true } catch (e) { setErr((e as Error).message); return false } finally { setBusy(false) }
  }
  const where = (b: Row) => { const e = d?.events.find((x) => x.id === b.event_id); return `${e?.name}, ${e?.slots.find((x) => x.id === b.slot_id)?.label}` }
  const count: Record<string, number> = { payments: t?.events.flatMap((e) => e.slots).reduce((n, s) => n + s.to_check, 0) ?? 0, jobs: t?.jobs.filter((j) => !j.done_at).length ?? 0 }
  const tab = (x: (typeof DAY)[number]) => (
    <a key={x.v} href={`#/desk?v=${x.v}`} aria-current={x.v === view ? 'page' : undefined}><x.Icon aria-hidden="true" /><span>{x.name}</span>{count[x.v] > 0 && <b>{count[x.v]}</b>}</a>
  )
  const p = d && { d, run, busy, where }
  const name = [...DAY, ...LEAD].find((x) => x.v === view)?.name ?? 'More'

  return (
    <div className="hq">
      <nav className="hq__nav" aria-label="Desk">
        <p className="hq__brand">Mela desk</p>
        {DAY.map(tab)}
        {lead && <div className="hq__lead">{LEAD.map(tab)}</div>}
      </nav>
      <main id="main" tabIndex={-1} className="hq__main">
        <header className="hq__head">
          <h1>{name}</h1>
          <a className="hq__more" href="#/desk?v=more" aria-current={view === 'more' ? 'page' : undefined}><Ellipsis aria-hidden="true" />More</a>
        </header>
        {err && <p role="alert" className="hq__err">{err}</p>}
        {view === 'scan' ? <Scan key={at.get('c') ?? ''} t={t} counted={recount} code={at.get('c') ?? ''} />
          : view === 'more' ? <More lead={lead} me={me} leave={leave} />
          : view === 'upi' ? <Upi run={run} busy={busy} />
          : !t || (all && !p) ? (err ? <button className="btn" onClick={() => { setErr(''); void load() }}>Try again</button> : <p role="status">Loading…</p>)
          : view === 'today' ? <Today t={t} lead={lead} />
          : view === 'jobs' ? <Jobs t={t} run={run} busy={busy} lead={lead} me={me} />
          : p && (view === 'people' ? <People key={at.toString()} {...p} event={at.get('e') ?? ''} slot={at.get('s') ?? ''} />
          : view === 'payments' ? <Payments {...p} due={p.d.bookings.filter((b) => b.status === 'review')} />
          : view === 'events' ? <Events {...p} /> : view === 'testers' ? <Testers {...p} /> : <Team {...p} me={me} />)}
      </main>
    </div>
  )
}

function More({ lead, me, leave }: { lead: boolean; me: string; leave: () => Promise<void> }) {
  return (
    <>
      {lead && <ul className="menu">{LEAD.map((x) => <li key={x.v}><a href={`#/desk?v=${x.v}`}><x.Icon aria-hidden="true" />{x.name}</a></li>)}</ul>}
      <p className="hq__sum">Signed in as <strong>{me}</strong>, {lead ? 'lead' : 'crew'}</p>
      <p className="row"><button className="btn btn--ghost" onClick={() => void leave()}>Sign out</button><a className="link" href="#/book">Booking page</a><a className="link" href="#/">Main site</a></p>
    </>
  )
}
