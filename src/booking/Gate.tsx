import { Tape } from '../components/Lockdown'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { isLocal, rpc, signInGoogle, signInLocal, signOut, whoAmI, type State } from './api'
import { renderGoogleButton } from './google'
import { mark, publish } from './live'
import { pushOff } from './push'
import { forget, kept } from './saved'

type Seen = { step: 'loading' } | { step: 'out' } | { step: 'error'; text: string } | { step: 'refused'; email: string } | { step: 'in'; email: string; state: State }

/** Sign-in, and the wall behind it: shows its children only to accounts the database lets in. */
export function Gate({ title, bare, saved, children }: { title: string; bare?: boolean; saved?: (trying: boolean, retry: () => void) => ReactNode; children: (s: State, email: string, reload: () => Promise<void>, leave: () => Promise<void>) => ReactNode }) {
  const [seen, setSeen] = useState<Seen>({ step: 'loading' })
  const reload = useCallback(async () => {
    try {
      const email = await whoAmI()
      if (!email) { mark(false); return setSeen({ step: 'out' }) }
      const state = await rpc<State | { allowed: false }>('my_state', {}, 4)
      mark(state.allowed); publish(state.allowed ? state : null)
      setSeen(state.allowed ? { step: 'in', email, state } : { step: 'refused', email })
    } catch (e) {
      // keep what is on screen if we already have it
      setSeen((s) => (s.step === 'in' ? s : { step: 'error', text: (e as Error).message }))
    }
  }, [])
  useEffect(() => { void reload() }, [reload])

  const leave = async () => { await pushOff().catch(() => {}); await signOut(); forget(); publish(null); await reload() }
  const wall = (h: string, body: ReactNode) => <main id="main" tabIndex={-1} className="page desk"><section className="wall"><h1>{h}</h1>{body}{bare && <p><a className="link" href="#/">Back to the main site</a></p>}</section></main>

  // passes kept on this phone show at once, and stay if the network never answers
  if (saved && kept() && (seen.step === 'loading' || seen.step === 'error')) return saved(seen.step === 'loading', () => { setSeen({ step: 'loading' }); void reload() })
  if (seen.step === 'loading') return wall(title, <p role="status">Loading…</p>)
  if (seen.step === 'error') return wall(title, <><p role="alert">{seen.text}</p><p><button className="btn" onClick={() => void reload()}>Try again</button></p></>)
  if (seen.step === 'out') return wall(title, <><p>Use your MDI Google account. You only do this once on this phone.</p><SignIn done={reload} /></>)
  if (seen.step === 'refused') return wall('Not open yet', <><p>Booking is being tested by the MART team. {seen.email} is not on the tester list.</p><p><button className="btn" onClick={() => void leave()}>Use another account</button></p></>)
  if (bare) return children(seen.state, seen.email, reload, leave) // brings its own frame
  return (
    <main id="main" tabIndex={-1} className="page desk">
      <Tape className="tape--desk" />
      <header className="desk__head">
        <h1>{title}</h1>
        <p>{seen.email} <button className="link" onClick={() => void leave()}>Sign out</button></p>
        {seen.state.demo && <p className="note">Demo for the MART team. Bookings here are tests, so do not send real money.</p>}
      </header>
      {children(seen.state, seen.email, reload, leave)}
    </main>
  )
}

function SignIn({ done }: { done: () => Promise<void> }) {
  const slot = useRef<HTMLDivElement>(null)
  const [err, setErr] = useState('')
  useEffect(() => {
    if (isLocal || !slot.current) return
    renderGoogleButton(slot.current, (token, nonce) => {
      signInGoogle(token, nonce).then(done).catch((e: Error) => setErr(e.message))
    }).catch((e: Error) => setErr(e.message))
  }, [done])
  if (isLocal) return (
    <div className="row">
      {['asha', 'ravi', 'meera', 'desk', 'stranger'].map((n) => <button key={n} className="btn btn--ghost" onClick={() => void signInLocal(`${n}@mdi.ac.in`).then(done)}>{n}</button>)}
    </div>
  )
  return <><div ref={slot} className="google" />{err && <p role="alert">{err}</p>}</>
}
