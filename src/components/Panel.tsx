import { useEffect, useRef } from 'react'

export interface ShotData {
  /** event shown, for whoever reads the source */
  label: string
  /** clip name in public/video (mp4 + jpg poster); shots without one use a photo */
  video?: string
  photo?: string
  focus?: string
  /** placement class in styles.css (.t-…) */
  at: string
}

const base = import.meta.env.BASE_URL

function wantsVideo() {
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches && !conn?.saveData
}

/**
 * One tile of the scene. The poster paints at once; the clip starts a beat later (staggered by
 * `order`, so a dozen decoders don't spin up in the same frame), fades in once it is actually
 * playing, and pauses whenever the tile is hidden (phones hide some, tab switches hide all).
 */
export function Shot({ s, order, lazy }: { s: ShotData; order: number; lazy?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const v = ref.current
    if (!v || !s.video || !wantsVideo()) return
    let timer = 0
    const io = new IntersectionObserver(([e]) => {
      clearTimeout(timer)
      if (e.isIntersecting) {
        timer = window.setTimeout(() => {
          if (!v.src) v.src = `${base}video/${s.video}.mp4`
          v.play().catch(() => { /* autoplay refused: the poster stays */ })
        }, v.src ? 0 : 600 + order * 220)
      } else {
        v.pause()
      }
    })
    io.observe(v)
    return () => { clearTimeout(timer); io.disconnect() }
  }, [s.video, order])

  const still = s.video ? `${base}video/${s.video}.jpg` : `${base}photos/${s.photo}.webp`

  return (
    <div className={`shot ${s.at}${s.video ? '' : ' shot--still'}`}>
      <img src={still} alt="" decoding="async" loading={lazy ? 'lazy' : undefined} style={{ objectPosition: s.focus }} />
      {s.video && (
        <video
          ref={ref}
          muted
          loop
          playsInline
          preload="none"
          aria-hidden="true"
          style={{ objectPosition: s.focus }}
          onPlaying={(e) => e.currentTarget.classList.add('is-playing')}
        />
      )}
    </div>
  )
}
