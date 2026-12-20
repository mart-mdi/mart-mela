import { useEffect, useRef } from 'react'

/*
 * Film grain: a tile of noise drawn once at load, jumping position a few times a second.
 * One layer, translate only.
 */
export function Grain() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const c = document.createElement('canvas')
    c.width = c.height = 160
    const ctx = c.getContext('2d')
    if (!ctx || !ref.current) return
    const img = ctx.createImageData(160, 160)
    for (let i = 0; i < img.data.length; i += 4) {
      const v = Math.random() * 255
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v
      img.data[i + 3] = 255
    }
    ctx.putImageData(img, 0, 0)
    ref.current.style.backgroundImage = `url(${c.toDataURL()})`
  }, [])
  return <div ref={ref} className="grain" aria-hidden="true" />
}

/*
 * Depth: on a desktop pointer, the layers slide against each other as the mouse moves. The far
 * scene drifts one way, the title and the front tape the other. Each layer's own `translate` is
 * written directly (no inherited CSS variable), eased toward the pointer in one rAF loop that
 * stops once it has settled.
 */
const LAYERS: [string, number][] = [
  ['.world', -14],
  ['.bulbs', -8],
  ['.tape--back', 6],
  ['.hero', 12],
  ['.tape--front', 22],
]

export function useDepth() {
  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const els = LAYERS.map(([sel, k]) => [document.querySelector<HTMLElement>(sel), k] as const)
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0
    const step = () => {
      x += (tx - x) * 0.07
      y += (ty - y) * 0.07
      for (const [el, k] of els) if (el) el.style.translate = `${(x * k).toFixed(2)}px ${(y * k * 0.6).toFixed(2)}px`
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.001 ? requestAnimationFrame(step) : 0
    }
    const onMove = (e: PointerEvent) => {
      tx = e.clientX / window.innerWidth - 0.5
      ty = e.clientY / window.innerHeight - 0.5
      if (!raf) raf = requestAnimationFrame(step)
    }
    window.addEventListener('pointermove', onMove)
    return () => { window.removeEventListener('pointermove', onMove); cancelAnimationFrame(raf) }
  }, [])
}
