import { useEffect, useState } from 'react'
import { rpc } from './api'
import { canPush, isIphone, pushIsOn, pushOff, pushOn } from './push'

/** Turns notifications on for this phone. Shown only once the sender has its key. */
export function Bell({ pushKey }: { pushKey: string }) {
  const [on, setOn] = useState<boolean>(), [busy, setBusy] = useState(false), [say, setSay] = useState('')
  useEffect(() => { pushIsOn().then(setOn, () => setOn(true)) }, [])
  const run = async (job: () => Promise<unknown>, then: boolean, ok = '') => {
    setBusy(true); setSay('')
    try { await job(); setOn(then); setSay(ok) } catch (e) { setSay((e as Error).message) } finally { setBusy(false) }
  }
  if (!canPush()) return isIphone()
    ? <div className="bell"><p><strong>Want notifications on your iPhone?</strong> Tap Share, then Add to Home Screen. Open MART Mela from there and sign in again.</p></div>
    : null
  if (on === undefined) return null
  return (
    <div className="bell">
      {on ? (
        <>
          <p>Notifications are on for this phone.</p>
          <p className="row"><button className="link" disabled={busy} onClick={() => void run(() => rpc('push_test'), true, 'A test is on its way. It can take a minute.')}>Send a test</button>
            <button className="link" disabled={busy} onClick={() => void run(pushOff, false)}>Turn off</button></p>
        </>
      ) : (
        <>
          <p>Get a notification when booking opens, when a seat or payment comes through, and 30 minutes before your slot.</p>
          <button className="btn btn--ghost" disabled={busy} onClick={() => void run(() => pushOn(pushKey), true)}>{busy ? 'Turning on…' : 'Turn on notifications'}</button>
        </>
      )}
      {say && <p role="status">{say}</p>}
    </div>
  )
}
