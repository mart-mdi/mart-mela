import { useEffect, useState } from 'react'
import { Padlock } from './Lockdown'

const fmt = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata',
  day: '2-digit', month: 'short', year: 'numeric',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
})

export function Star() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" />
    </svg>
  )
}

/**
 * The surveillance layer, reduced to two bars. Top: camera feed and the threat level (four stars,
 * flashing). Bottom: live IST clock and the lock line.
 * Easter egg: keep poking the police tape and the fifth star lights up, with a stamp.
 */
export function Hud({ done }: { done: boolean }) {
  const [now, setNow] = useState(() => new Date())
  const [hot, setHot] = useState(false)
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(id)
  }, [])
  useEffect(() => {
    let pokes: number[] = []
    let cool = 0
    const onPoke = () => {
      const t = performance.now()
      pokes = [...pokes.filter((p) => t - p < 4000), t]
      if (pokes.length >= 4) {
        pokes = []
        setHot(true)
        clearTimeout(cool)
        cool = window.setTimeout(() => setHot(false), 5000)
      }
    }
    window.addEventListener('mela:poke', onPoke)
    return () => { window.removeEventListener('mela:poke', onPoke); clearTimeout(cool) }
  }, [])

  return (
    <>
      <div className="bar bar--top" aria-hidden="true">
        <p className="bar__feed"><span className="bar__rec" />Live · Cam 04 · MDI Gurgaon</p>
        <div className={`stars${hot ? ' stars--hot' : ''}`}>
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} className={i < 4 || hot ? 'is-on' : undefined} style={{ ['--s' as string]: i }}><Star /></span>
          ))}
        </div>
      </div>
      {hot && <p className="caught" aria-hidden="true"><span>Nice try</span><small>Still locked till 16.01.27</small></p>}
      <div className="bar bar--bottom">
        <p className="bar__clock" aria-hidden="true">{fmt.format(now).replace(',', '')} IST</p>
        <p className="bar__lock"><Padlock className="bar__padlock" />{done ? 'The gates are open' : 'Locked down until the day'}</p>
      </div>
    </>
  )
}
