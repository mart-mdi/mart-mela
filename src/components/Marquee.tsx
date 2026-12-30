import { useEffect, useRef } from 'react'

/*
 * The fairground sign the tabs are painted on. An arch rises out of the middle of the bar, bulbs
 * chase along its edge, and Home is a giant wheel turning inside real (shader) fire.
 */

const VERT = 'attribute vec2 p; varying vec2 uv; void main() { uv = p; gl_Position = vec4(p, 0.0, 1.0); }'
const FRAG = `
precision mediump float;
varying vec2 uv; uniform float t; uniform float power;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 4375.85); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) { return noise(p) * 0.55 + noise(p * 2.1 + 9.0) * 0.3 + noise(p * 4.3 + 3.0) * 0.15; }
void main() {
  // the wheel's hub sits low in the frame; everything above it is room for the flames to climb
  vec2 q = uv - vec2(0.0, -0.36);
  float up = max(q.y, 0.0);
  float n = fbm(vec2(q.x * 3.2, q.y * 2.0 - t * 2.1));
  float m = fbm(vec2(q.x * 7.0 + 4.0, q.y * 3.4 - t * 3.3));
  q.x += (n - 0.5) * up * 0.4;
  float r = length(vec2(q.x * (1.0 + up * 1.15), q.y > 0.0 ? q.y * mix(0.8, 0.62, power) : q.y * 1.05));
  float heat = 0.5 - r + (n - 0.42) * (0.3 + up * 1.05) + (m - 0.5) * 0.16;
  heat = clamp(heat * 3.0, 0.0, 1.0) * smoothstep(1.0, 0.72, abs(uv.x)) * smoothstep(0.72, 0.2, uv.y) * smoothstep(-1.0, -0.86, uv.y);
  vec3 c = mix(vec3(0.75, 0.06, 0.01), vec3(1.0, 0.36, 0.04), smoothstep(0.08, 0.45, heat));
  c = mix(c, vec3(1.0, 0.76, 0.22), smoothstep(0.42, 0.8, heat));
  c = mix(c, vec3(1.0, 0.95, 0.74), 0.7 * smoothstep(0.88, 1.0, heat));
  float a = smoothstep(0.02, 0.3, heat);
  gl_FragColor = vec4(c * a, a);
}`

function WheelFire({ big }: { big: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const target = useRef(big ? 1 : 0)
  useEffect(() => { target.current = big ? 1 : 0 }, [big])

  useEffect(() => {
    const c = ref.current!
    const g = c.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false })
    if (!g) return // the painted glow behind the wheel stands in
    const prog = g.createProgram()!
    for (const [type, src] of [[g.VERTEX_SHADER, VERT], [g.FRAGMENT_SHADER, FRAG]] as const) {
      const s = g.createShader(type)!
      g.shaderSource(s, src); g.compileShader(s); g.attachShader(prog, s)
    }
    g.linkProgram(prog)
    if (!g.getProgramParameter(prog, g.LINK_STATUS)) return
    g.useProgram(prog)
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer())
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW)
    g.enableVertexAttribArray(0)
    g.bindAttribLocation(prog, 0, 'p')
    g.vertexAttribPointer(g.getAttribLocation(prog, 'p'), 2, g.FLOAT, false, 0, 0)
    const uT = g.getUniformLocation(prog, 't'), uP = g.getUniformLocation(prog, 'power')
    let power = target.current, raf = 0, last = 0
    const draw = (now: number) => {
      power += (target.current - power) * 0.12
      g.uniform1f(uT, (now / 1000) % 600); g.uniform1f(uP, power)
      g.drawArrays(g.TRIANGLES, 0, 3)
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { draw(2000); return }
    // 30 frames a second is plenty for a flame this small; the browser stops it in hidden tabs
    const tick = (now: number) => { raf = requestAnimationFrame(tick); if (now - last > 32) { last = now; draw(now) } }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  return <canvas ref={ref} width="190" height="190" className="wheel__fire" />
}

const SPOKES = Array.from({ length: 8 }, (_, i) => (i / 8) * Math.PI * 2)
const at = (a: number, r: number) => [50 + Math.cos(a) * r, 50 + Math.sin(a) * r] as const

/** Home: the giant wheel, burning. */
export function Wheel({ big }: { big: boolean }) {
  return (
    <i className="wheel" aria-hidden="true">
      <WheelFire big={big} />
      <svg viewBox="0 0 100 100">
        <g className="wheel__turn">
          <circle cx="50" cy="50" r="38" fill="#1a050533" stroke="#160406" strokeWidth="7" />
          <circle cx="50" cy="50" r="38" fill="none" stroke="#ffcf5a" strokeWidth="1.6" />
          <circle cx="50" cy="50" r="23" fill="none" stroke="#160406" strokeWidth="3" />
          {SPOKES.map((a) => { const [x, y] = at(a, 37); return <path key={a} d={`M50 50L${x} ${y}`} stroke="#160406" strokeWidth="3.6" /> })}
          {SPOKES.map((a) => { const [x, y] = at(a, 40); return <g key={a}><circle cx={x} cy={y} r="7.5" fill="#160406" /><circle cx={x} cy={y} r="4.6" fill="#fff3c4" /></g> })}
        </g>
        <circle cx="50" cy="50" r="10" fill="#160406" /><circle cx="50" cy="50" r="5.5" fill="#ffd52e" />
      </svg>
    </i>
  )
}

// the arch is one bezier each side; bulbs are set along the same curve
const ARCH = 'M0 50C44 50 44 5 110 5S176 50 220 50'
const curve = (t: number) => {
  const b = (p: number[]) => (1 - t) ** 3 * p[0] + 3 * (1 - t) ** 2 * t * p[1] + 3 * (1 - t) * t * t * p[2] + t ** 3 * p[3]
  return [b([0, 44, 44, 110]), b([50, 50, 5, 5])] as const
}
const ARCH_BULBS = Array.from({ length: 9 }, (_, i) => curve((i + 0.5) / 9)).flatMap(([x, y]) => [[x, y], [220 - x, y]])

/** The lacquered board, its brass rail and the two sets of chasing bulbs. */
export function Board() {
  return (
    <span className="board" aria-hidden="true">
      <i className="board__bulbs" /><i className="board__bulbs board__bulbs--b" />
      <svg className="board__arch" viewBox="0 0 220 74">
        <defs>
          <linearGradient id="board-lacquer" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#a3162a" /><stop offset=".68" stopColor="#6d0d1c" /><stop offset="1" stopColor="#590a17" /></linearGradient>
          <linearGradient id="board-brass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff0b0" /><stop offset=".5" stopColor="#e2a52b" /><stop offset="1" stopColor="#8f5a12" /></linearGradient>
        </defs>
        <path d={`${ARCH}V74H0Z`} fill="url(#board-lacquer)" />
        <path d={ARCH} fill="none" stroke="#1a0508" strokeWidth="9" /><path d={ARCH} fill="none" stroke="url(#board-brass)" strokeWidth="5" />
        {[0, 1].map((set) => (
          <g key={set} className={`board__set board__set--${set}`}>
            {ARCH_BULBS.filter((_, i) => (i >> 1) % 2 === set).map(([x, y]) => <g key={`${x}`}><circle cx={x} cy={y} r="6" fill="#ffc24a" opacity=".35" /><circle cx={x} cy={y} r="2.7" fill="#fff6d2" /></g>)}
          </g>
        ))}
      </svg>
    </span>
  )
}
