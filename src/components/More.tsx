import { useEffect, useState } from 'react'

/** "There's more below": sits over the tab bar while a scrolling page is still at its top. */
export function More({ side }: { side: 'left' | 'right' }) {
  const [on, setOn] = useState(false)
  useEffect(() => {
    const look = () => setOn(window.scrollY < 24 && document.documentElement.scrollHeight > window.innerHeight + 120)
    const ro = new ResizeObserver(look) // pages load on their own, and grow as they do
    ro.observe(document.body)
    window.addEventListener('scroll', look, { passive: true })
    return () => { ro.disconnect(); window.removeEventListener('scroll', look) }
  }, [])
  const go = () => window.scrollTo({
    top: window.innerHeight * 0.75,
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
  })
  return (
    <button type="button" className={`more more--${side}${on ? ' is-on' : ''}`} onClick={go} tabIndex={on ? 0 : -1} aria-hidden={!on}>
      <span>Scroll for more</span>
      <svg viewBox="0 0 20 22" aria-hidden="true"><path d="M3 3l7 7 7-7" /><path d="M3 12l7 7 7-7" /></svg>
    </button>
  )
}
