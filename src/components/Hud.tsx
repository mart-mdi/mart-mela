import { useEffect, useState } from 'react'

const fmt = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata',
  day: '2-digit', month: '2-digit', year: 'numeric',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
})

function Star() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" />
    </svg>
  )
}

/** CCTV overlay: viewfinder corners, REC, camera id, live IST clock, threat stars. */
export function Hud() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(id)
  }, [])
  const stamp = fmt.format(now).replace(',', '').replaceAll('/', '.')

  return (
    <div className="hud" aria-hidden="true">
      <span className="hud__corner hud__corner--tl" />
      <span className="hud__corner hud__corner--tr" />
      <span className="hud__corner hud__corner--bl" />
      <span className="hud__corner hud__corner--br" />

      <p className="hud__rec"><span className="hud__dot" />REC <span className="hud__cam">CAM 04 · MDI GURGAON</span></p>
      <div className="hud__stars">{[0, 1, 2, 3, 4].map((i) => <span key={i} style={{ ['--s' as string]: i }}><Star /></span>)}</div>
      <p className="hud__clock">{stamp} IST</p>
      <p className="hud__status">STATUS <b>SEALED</b></p>
    </div>
  )
}
