import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { rpc, when, type Row, type Today } from '../booking/api'
import { makeReader, passCode } from './reader'
import { STATUS } from './shared'

interface Checked { ok: boolean; elsewhere: boolean; status: Row['status']; name: string; roll: string; event: string; slot: string; checked_in_at: string | null }
const DOOR = 'mela-desk-door'

export function Scan({ t, code: given, counted }: { t?: Today; code: string; counted: () => void }) {
  const [door, setDoor] = useState(() => localStorage.getItem(DOOR) ?? '')
  const [code, setCode] = useState(given), [r, setR] = useState<Checked>(), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const [cam, setCam] = useState<'off' | 'starting' | 'on'>('off')
  const video = useRef<HTMLVideoElement>(null), working = useRef(false), last = useRef({ text: '', at: 0 })
  const here = t?.events.find((e) => e.id === door)
  const inside = here?.slots.reduce((n, s) => n + s.here, 0) ?? 0, due = here?.slots.reduce((n, s) => n + s.confirmed, 0) ?? 0

  const check = useCallback(async (c: string) => {
    if (working.current) return
    working.current = true; setBusy(true); setErr(''); setR(undefined)
    try {
      const out = await rpc<Checked>('desk_check_in', { p_code: c, p_event: door || null })
      setR(out); setCode(''); if (out.ok) counted(); navigator.vibrate?.(out.ok ? 80 : [80, 60, 80, 60, 200])
    } catch (e) { setErr((e as Error).message); navigator.vibrate?.([80, 60, 200]) } finally { working.current = false; setBusy(false) }
  }, [door, counted])

  useEffect(() => {
    if (cam === 'off') return
    let stop = false, stream: MediaStream | undefined
    void (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        const v = video.current
        if (stop || !v) return stream.getTracks().forEach((k) => k.stop())
        v.srcObject = stream; await v.play()
        const read = await makeReader()
        setCam('on')
        while (!stop) {
          const text = working.current ? null : await read(v).catch(() => null)
          // the same pass stays in view for a while: read it once
          if (text && !stop && (text !== last.current.text || Date.now() - last.current.at > 6000)) {
            last.current = { text, at: Date.now() }
            const c = passCode(text)
            if (c) await check(c); else { setR(undefined); setErr('That QR code is not a Mela pass.') }
          } else if (text) last.current.at = Date.now()
          await new Promise((k) => setTimeout(k, 180))
        }
      } catch { if (!stop) { setErr('The camera did not open. Allow it for this site in your browser, or type the code.'); setCam('off') } }
    })()
    return () => { stop = true; stream?.getTracks().forEach((k) => k.stop()) }
  }, [cam === 'off', check]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="scan">
      <div className="form"><label>Which event are you at?
        <select value={door} onChange={(e) => { setDoor(e.target.value); localStorage.setItem(DOOR, e.target.value); setR(undefined); setErr('') }}>
          <option value="">Any event</option>{t?.events.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
        </select></label></div>
      {here && <p className="hq__sum"><strong>{inside} of {due}</strong> checked in for {here.name}</p>}

      <div className="scan__out" aria-live="assertive">
        {r && <p className={r.ok ? 'verdict verdict--ok' : 'verdict verdict--no'}>
          <strong>{r.ok ? 'Let them in' : r.elsewhere ? 'Wrong event' : r.checked_in_at ? 'Already used' : 'Do not let in'}</strong>
          <span className="verdict__who">{r.name}, {r.roll}</span>
          <span className="verdict__slot">{r.event}, {r.slot}</span>
          {!r.ok && !r.elsewhere && (r.checked_in_at ? `Checked in ${when(r.checked_in_at)}.` : `Status: ${STATUS[r.status]}.`)}
          {r.elsewhere && 'Their pass has not been used up.'}
        </p>}
        {err && <p className="verdict verdict--no"><strong>Not checked in</strong>{err}</p>}
        {busy && <p className="verdict">Checking…</p>}
      </div>

      {cam === 'off'
        ? <button className="btn scan__start" onClick={() => { setErr(''); setCam('starting') }}>Open the scanner</button>
        : <div className="scan__cam"><video ref={video} muted playsInline aria-label="Camera view" />{cam === 'starting' && <p>Opening the camera…</p>}<button className="btn btn--ghost" onClick={() => setCam('off')}>Close the scanner</button></div>}

      <form className="form" onSubmit={(e: FormEvent) => { e.preventDefault(); void check(code) }}>
        <label>Or type the pass code<input className="code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={8} minLength={8} autoComplete="off" autoCapitalize="characters" required /></label>
        <button className="btn btn--ghost" disabled={busy}>Check in</button>
      </form>
    </div>
  )
}
