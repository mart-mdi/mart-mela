/*
 * Strings of fairground bulbs draped across the top of the frame. Every other bulb is in one of
 * two groups that take turns lighting, which reads as a chase. Two layers blinking, nothing else.
 */

const W = 1000
const H = 140

// a sagging string from (x0, y0) to (x1, y1), dropping `sag` at its middle, with n bulbs on it
function string(x0: number, y0: number, x1: number, y1: number, sag: number, n: number) {
  const pts: [number, number][] = []
  for (let i = 0; i <= n; i++) {
    const t = i / n
    pts.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + sag * 4 * t * (1 - t)])
  }
  return pts
}

const STRINGS = [string(-20, 6, 520, 18, 70, 22), string(480, 18, 1020, 4, 62, 22)]

export function Bulbs() {
  const all = STRINGS.flat()
  const group = (odd: number) => all.filter((_, i) => i % 2 === odd).map(([x, y], i) => (
    <g key={i}>
      <circle cx={x} cy={y + 5} r="9" fill="url(#bulb-halo)" />
      <circle cx={x} cy={y + 5} r="2.6" fill="#fff4c8" />
    </g>
  ))
  return (
    <svg className="bulbs" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <radialGradient id="bulb-halo">
          <stop offset="0" stopColor="#ffd77a" stopOpacity="0.9" />
          <stop offset="1" stopColor="#ff9a3c" stopOpacity="0" />
        </radialGradient>
      </defs>
      {STRINGS.map((s, i) => (
        <polyline key={i} points={s.map((p) => p.join(',')).join(' ')} fill="none" stroke="#0d0a12" strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
      ))}
      <g className="bulbs__a">{group(0)}</g>
      <g className="bulbs__b">{group(1)}</g>
    </svg>
  )
}
