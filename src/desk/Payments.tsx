import { useState } from 'react'
import { shotUrl, type Row } from '../booking/api'
import { Sure, type P } from './shared'

export function Payments({ due, run, busy, where }: P & { due: Row[] }) {
  if (!due.length) return <p>No payments to check. New ones appear here when a student sends their UPI reference and screenshot.</p>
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
