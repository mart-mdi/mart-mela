import { useEffect, useRef } from 'react'

export interface ShotData {
  /** clip name in public/video (mp4 + jpg poster); shots without one use a photo */
  video?: string
  /** has a lighter `<name>-sm.mp4` for phones */
  small?: boolean
  photo?: string
  focus?: string
}

const base = import.meta.env.BASE_URL

function wantsVideo() {
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches && !conn?.saveData
}

/**
 * One shot in the panning reel. Shows its poster frame, loads the clip only as it nears the
 * screen, fades it in once playing, and pauses it once it has drifted off.
 */
export function Shot({ s }: { s: ShotData }) {
  const ref = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const v = ref.current
    if (!v || !s.video || !wantsVideo()) return
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        if (!v.src) {
          const phone = window.matchMedia('(max-width: 760px)').matches
          v.src = `${base}video/${s.video}${s.small && phone ? '-sm' : ''}.mp4`
        }
        v.play().catch(() => { /* autoplay refused: the poster stays */ })
      } else {
        v.pause()
      }
    }, { rootMargin: '0px 40% 0px 40%' })
    io.observe(v)
    return () => io.disconnect()
  }, [s.video, s.small])

  const still = s.video ? `${base}video/${s.video}.jpg` : `${base}photos/${s.photo}.webp`

  return (
    <div className={`shot${s.video ? '' : ' shot--still'}`}>
      <img src={still} alt="" decoding="async" style={{ objectPosition: s.focus }} />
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
