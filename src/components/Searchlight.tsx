import { useEffect, useRef } from 'react'

/*
 * A helicopter searchlight sweeping the fest. The scene sits under a dark sheet with a soft hole
 * in it; the hole wanders on its own and, on a desktop pointer, drifts toward the cursor.
 * Moved with transform only, so it stays on the compositor.
 */
export function Searchlight() {
  const ref = useRef<HTMLDivElement>(null)
  const tagRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let x = window.innerWidth * 0.3
    let y = window.innerHeight * 0.3
    let px = -1
    let py = -1
    let lastMove = 0
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    const onMove = (e: PointerEvent) => { px = e.clientX; py = e.clientY; lastMove = performance.now() }
    if (fine) window.addEventListener('pointermove', onMove)

    // every few frames, read which event sits under the beam and name it
    let frame = 0
    let current = ''
    const identify = () => {
      const tag = tagRef.current
      if (!tag) return
      const hit = document.elementsFromPoint(x, y).find((n) => n instanceof HTMLElement && n.dataset.label) as HTMLElement | undefined
      const name = hit?.dataset.label ?? ''
      if (name === current) return
      current = name
      tag.classList.remove('is-on')
      if (name) {
        tag.textContent = name
        void tag.offsetWidth
        tag.classList.add('is-on')
      }
    }

    let raf = 0
    const tick = (now: number) => {
      if (++frame % 12 === 0) identify()
      const w = window.innerWidth
      const h = window.innerHeight
      const s = now / 1000
      // a lazy figure-of-eight over the scene, steered by the pointer for 2.5s after it moves
      let tx = w * (0.5 + 0.38 * Math.sin(s * 0.23))
      let ty = h * (0.5 + 0.3 * Math.sin(s * 0.37 + 1.2))
      if (fine && px >= 0 && now - lastMove < 2500) { tx = px; ty = py }
      x += (tx - x) * 0.035
      y += (ty - y) * 0.035
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('pointermove', onMove) }
  }, [])

  return (
    <div className="search" aria-hidden="true">
      <div ref={ref} className="search__sheet"><span className="search__spot" /><span ref={tagRef} className="search__tag" /></div>
    </div>
  )
}
