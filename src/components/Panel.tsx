import { useEffect, useRef, useState } from 'react'

export interface PanelData {
  area: string
  label: string
  /** clip name in public/video (mp4 + jpg poster); panels without one use a photo */
  video?: string
  /** has a lighter `<name>-sm.mp4` for phones */
  small?: boolean
  photo?: string
  focus?: string
  sealed?: boolean
  drift?: 'l' | 'r' | 'u' | 'd'
}

const base = import.meta.env.BASE_URL

function wantsVideo() {
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches && !conn?.saveData
}

/**
 * A key-art panel. Video panels show their poster frame first, load the clip only when the
 * panel is on screen, fade it in once it is actually playing, and pause it when it leaves.
 */
export function Panel({ p, i }: { p: PanelData; i: number }) {
  const ref = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    const v = ref.current
    if (!v || !p.video || !wantsVideo()) return
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        if (!v.src) {
          const phone = window.matchMedia('(max-width: 760px)').matches
          v.src = `${base}video/${p.video}${p.small && phone ? '-sm' : ''}.mp4`
        }
        v.play().catch(() => { /* autoplay refused: the poster stays */ })
      } else {
        v.pause()
      }
    }, { threshold: 0.15 })
    io.observe(v)
    return () => io.disconnect()
  }, [p.video, p.small])

  const still = p.video ? `${base}video/${p.video}.jpg` : `${base}photos/${p.photo}.webp`

  return (
    <figure
      className={`panel panel--${p.area}${p.video ? '' : ` drift-${p.drift ?? 'u'}`}${playing ? ' is-playing' : ''}`}
      style={{ gridArea: p.area, ['--i' as string]: i }}
    >
      <img className="panel__still" src={still} alt="" decoding="async" style={{ objectPosition: p.focus }} />
      {p.video && (
        <video
          ref={ref}
          className="panel__video"
          muted
          loop
          playsInline
          preload="none"
          aria-hidden="true"
          style={{ objectPosition: p.focus }}
          onPlaying={() => setPlaying(true)}
        />
      )}
      <figcaption className="panel__label">{p.label}</figcaption>
      {p.sealed && <span className="stamp" aria-hidden="true">Sealed</span>}
    </figure>
  )
}
