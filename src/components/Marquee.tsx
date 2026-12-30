import { useEffect, useRef, useState, type CSSProperties } from 'react'

/*
 * The tab bar as a fairground sign: five backlit windows onto the fest behind red lacquer, a brass
 * rail with bulbs along the top, and an arch in the rail that slides to the tab you are on. Under
 * the arch the window is unlacquered and tall, and its clip plays; only that one clip ever loads.
 *
 * The arch is a frame sliding right while the footage inside slides left by the same amount, so the
 * footage stays put and the frame uncovers it. Transform only.
 */

export interface MarqueeTab { to: string; name: string; clip: string; focus: string }

const RISE = 60 // how far the arch climbs above the rail
const SHOULDER = 34 // how far the curve runs out past the tab on each side
const BAR = 64

const canPlay = () => {
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches && !conn?.saveData
}

/** The arch over a tab `w` wide: half of it is this bezier, the other half its mirror. */
function arch(w: number) {
  const half = w / 2 + SHOULDER, full = half * 2, top = 5
  const px = [0, half * 0.44, half * 0.36, half], py = [RISE, RISE, top, top]
  const at = (t: number, p: number[]) => (1 - t) ** 3 * p[0] + 3 * (1 - t) ** 2 * t * p[1] + 3 * (1 - t) * t * t * p[2] + t ** 3 * p[3]
  const line = (dx: number) => `M${dx} ${RISE}C${px[1] + dx} ${RISE} ${px[2] + dx} ${top} ${half + dx} ${top}S${full - px[1] + dx} ${RISE} ${full + dx} ${RISE}`
  const n = Math.round(half / 13)
  const bulbs = Array.from({ length: n }, (_, i) => (i + 0.5) / n).flatMap((t, i) => {
    const x = at(t, px), y = at(t, py)
    return [{ x, y, set: i % 2 }, { x: full - x, y, set: i % 2 }]
  })
  return { full, line: line(0), window: `${line(-SHOULDER)}V${RISE + BAR + 60}H${-SHOULDER}Z`, bulbs }
}

export function Marquee({ tabs, current }: { tabs: MarqueeTab[]; current: number }) {
  const row = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(() => Math.min(window.innerWidth / tabs.length, 152))
  const [play] = useState(canPlay)
  const [ready, setReady] = useState('')
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width / tabs.length))
    ro.observe(row.current!)
    return () => ro.disconnect()
  }, [tabs.length])

  const a = arch(w)
  const on = tabs[current]
  const x = (px: number): CSSProperties => ({ transform: `translateX(${px}px)` })
  const still = (t: MarqueeTab) => <img src={`${import.meta.env.BASE_URL}video/${t.clip}.jpg`} alt="" style={{ objectPosition: t.focus }} />

  return (
    <div className="marquee" ref={row}>
      <div className="marquee__back" aria-hidden="true">
        {tabs.map((t) => <i key={t.to}>{still(t)}</i>)}
      </div>

      <div className="marquee__arch" style={{ ...x(current * w - SHOULDER), width: a.full }} aria-hidden="true">
        <svg width={a.full} height={RISE + BAR}><path d={`${a.line}V${RISE + 10}H0Z`} fill="#5d0b18" /></svg>
      </div>
      <div className="marquee__lit" style={{ ...x(current * w), width: w, clipPath: `path('${a.window}')` }} aria-hidden="true">
        <div className="marquee__strip" style={{ ...x(-current * w), width: w * tabs.length }}>
          {tabs.map((t) => (
            <i key={t.to}>
              {still(t)}
              {play && t === on && (
                <video key={t.clip} className={ready === t.clip ? 'is-on' : undefined} src={`${import.meta.env.BASE_URL}video/${t.clip}.mp4`} style={{ objectPosition: t.focus }}
                  autoPlay muted loop playsInline onPlaying={() => setReady(t.clip)} />
              )}
            </i>
          ))}
        </div>
      </div>
      <div className="marquee__arch marquee__arch--rail" style={{ ...x(current * w - SHOULDER), width: a.full }} aria-hidden="true">
        <svg width={a.full} height={RISE + BAR}>
          <defs>
            <linearGradient id="brass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff3c0" /><stop offset=".35" stopColor="#e9b23c" /><stop offset="1" stopColor="#8a5410" /></linearGradient>
            <radialGradient id="bulb" cx=".42" cy=".36" r=".62"><stop offset="0" stopColor="#fff" /><stop offset=".45" stopColor="#fff0b8" /><stop offset=".8" stopColor="#ffb63a" /><stop offset="1" stopColor="#a85a0c" /></radialGradient>
            <radialGradient id="halo"><stop offset="0" stopColor="#ffcf63" stopOpacity=".75" /><stop offset="1" stopColor="#ff9a2e" stopOpacity="0" /></radialGradient>
          </defs>
          <path d={a.line} fill="none" stroke="#1a0508" strokeWidth="10" />
          <path d={a.line} fill="none" stroke="url(#brass)" strokeWidth="6.5" />
          <path d={a.line} fill="none" stroke="#fffbe6" strokeOpacity=".55" strokeWidth="1" transform="translate(0 -2)" />
          {[0, 1].map((set) => (
            <g key={set} className={`marquee__set marquee__set--${set}`}>
              {a.bulbs.filter((b) => b.set === set).map((b) => <g key={b.x}><circle cx={b.x} cy={b.y} r="10" fill="url(#halo)" /><circle cx={b.x} cy={b.y} r="3.4" fill="url(#bulb)" /></g>)}
            </g>
          ))}
        </svg>
      </div>

      {tabs.map((t) => <a key={t.to} className="tabs__tab" href={t.to} aria-current={t === on ? 'page' : undefined}><span>{t.name}</span></a>)}
    </div>
  )
}
