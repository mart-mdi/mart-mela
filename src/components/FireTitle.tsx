import { useEffect, useRef, useState } from 'react'

/*
 * MART MELA, burning. The DOM title sets the layout (and is what screen readers get); a WebGL
 * canvas redraws the same letters as molten metal and grows real-time flames off them.
 * The letters are rasterised into a mask (R = sharp, G = blurred), and a noise shader samples
 * that mask below each pixel, so heat rises from the strokes. It ignites ~2.3s after load.
 * No WebGL or reduced motion: the CSS fallback title shows instead.
 */

const VERT = `
attribute vec2 p;
varying vec2 uv;
void main() { uv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`

const FRAG = `
precision highp float;
varying vec2 uv;
uniform sampler2D uMask;
uniform float uTime;
uniform float uAspect;
uniform float uIgnite;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 17.0; a *= 0.5; }
  return v;
}
vec3 ramp(float h) {
  vec3 c = mix(vec3(0.0), vec3(0.55, 0.03, 0.0), smoothstep(0.05, 0.3, h));
  c = mix(c, vec3(1.0, 0.32, 0.02), smoothstep(0.28, 0.55, h));
  c = mix(c, vec3(1.0, 0.72, 0.18), smoothstep(0.5, 0.78, h));
  return mix(c, vec3(1.0, 0.97, 0.85), smoothstep(0.78, 1.0, h));
}

void main() {
  float t = uTime;
  vec2 q = vec2(uv.x * uAspect, uv.y);

  // turbulence scrolling upward: slow body, fast licks
  float n1 = fbm(q * vec2(4.0, 2.2) - vec2(0.0, t * 1.1));
  float n2 = fbm(q * vec2(9.0, 4.0) - vec2(t * 0.2, t * 2.6));

  // heat climbs from the strokes: sample the letters at steps below this pixel, each step
  // further down weighs less, so flames taper with height and break into tongues
  float heat = 0.0;
  float dy = 0.042 * uIgnite;
  float dither = hash(uv * 911.0 + fract(t * 7.0));
  for (int k = 1; k <= 7; k++) {
    float fk = float(k) - 0.6 * dither;
    vec2 j = vec2((fbm(q * 3.0 + vec2(fk * 3.1, -t * 1.7)) - 0.5) * 0.06 * fk * 0.5, 0.0);
    heat += texture2D(uMask, uv + j - vec2(0.0, fk * dy)).g * (1.0 - fk * 0.13);
  }
  heat *= 0.36;
  float tongues = smoothstep(0.3, 0.75, n2 + 0.35 * (n1 - 0.5));
  heat = heat * (0.35 + 1.1 * tongues) - 0.18 * (1.0 - n1);
  heat = clamp(heat * uIgnite, 0.0, 1.0);

  // the letters: molten, hottest in the middle of each stroke, flickering from inside
  float sharp = texture2D(uMask, uv).r;
  float core = texture2D(uMask, uv).g;
  float inner = 0.44 + 0.46 * core + 0.12 * (n2 - 0.5);
  vec3 letter = ramp(clamp(inner * mix(0.55, 1.0, uIgnite), 0.0, 1.0));

  vec3 fire = ramp(heat * 1.15);
  float fireA = smoothstep(0.06, 0.45, heat);
  vec3 col = mix(fire * fireA, letter, sharp);
  gl_FragColor = vec4(col, max(fireA, sharp));
}`

function canRun() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
  const c = document.createElement('canvas')
  return !!c.getContext('webgl', { premultipliedAlpha: true })
}

export function FireTitle({ words }: { words: string[] }) {
  const titleRef = useRef<HTMLHeadingElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [gl, setGl] = useState<boolean | null>(null)

  useEffect(() => setGl(canRun()), [])

  useEffect(() => {
    if (!gl) return
    const title = titleRef.current!
    const canvas = canvasRef.current!
    const ctx = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true })
    if (!ctx) return setGl(false)
    const g = ctx

    const sh = (type: number, src: string) => {
      const s = g.createShader(type)!
      g.shaderSource(s, src)
      g.compileShader(s)
      return s
    }
    const prog = g.createProgram()!
    g.attachShader(prog, sh(g.VERTEX_SHADER, VERT))
    g.attachShader(prog, sh(g.FRAGMENT_SHADER, FRAG))
    g.linkProgram(prog)
    if (!g.getProgramParameter(prog, g.LINK_STATUS)) return setGl(false)
    g.useProgram(prog)

    const buf = g.createBuffer()
    g.bindBuffer(g.ARRAY_BUFFER, buf)
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW)
    const loc = g.getAttribLocation(prog, 'p')
    g.enableVertexAttribArray(loc)
    g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0)

    const tex = g.createTexture()
    g.bindTexture(g.TEXTURE_2D, tex)
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR)
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR)
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE)
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE)

    const uTime = g.getUniformLocation(prog, 'uTime')
    const uAspect = g.getUniformLocation(prog, 'uAspect')
    const uIgnite = g.getUniformLocation(prog, 'uIgnite')
    g.uniform1i(g.getUniformLocation(prog, 'uMask'), 0)
    g.enable(g.BLEND)
    g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA)

    const mask = document.createElement('canvas')

    // rasterise the title's own word boxes into the mask, so canvas letters sit exactly on the DOM ones
    const build = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 760 ? 1.5 : 1.75)
      const box = canvas.getBoundingClientRect()
      canvas.width = Math.round(box.width * dpr)
      canvas.height = Math.round(box.height * dpr)
      mask.width = canvas.width
      mask.height = canvas.height
      const m = mask.getContext('2d')!
      const cs = getComputedStyle(title)
      const size = parseFloat(cs.fontSize) * dpr
      m.clearRect(0, 0, mask.width, mask.height)
      m.font = `900 ${size}px ${cs.fontFamily}`
      m.textBaseline = 'alphabetic'
      const asc = m.measureText('M').fontBoundingBoxAscent
      const spans = title.querySelectorAll<HTMLSpanElement>('.fire__core .w')
      const draw = (fill: string, blur: number) => {
        m.save()
        m.fillStyle = blur ? '#000' : fill
        if (blur) {
          // shadow-only draw: the glyphs go off canvas, their blurred shadow lands in place
          m.shadowColor = fill
          m.shadowBlur = blur
          m.shadowOffsetX = 20000
        }
        m.globalCompositeOperation = 'lighter'
        spans.forEach((sp) => {
          const r = sp.getBoundingClientRect()
          m.fillText(sp.textContent ?? '', (r.left - box.left) * dpr - (blur ? 20000 : 0), (r.top - box.top) * dpr + asc)
        })
        m.restore()
      }
      draw('#ff0000', 0)
      draw('#00ff00', size * 0.05)
      g.viewport(0, 0, canvas.width, canvas.height)
      g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true)
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, mask)
      g.uniform1f(uAspect, canvas.width / canvas.height)
    }

    let raf = 0
    let alive = true
    const start = performance.now()
    const frame = (now: number) => {
      const t = (now - start) / 1000
      g.uniform1f(uTime, t)
      const ig = Math.min(1, Math.max(0, (t - 2.3) / 1.3))
      g.uniform1f(uIgnite, ig * ig * (3 - 2 * ig))
      g.clearColor(0, 0, 0, 0)
      g.clear(g.COLOR_BUFFER_BIT)
      g.drawArrays(g.TRIANGLE_STRIP, 0, 4)
      raf = requestAnimationFrame(frame)
    }

    const ro = new ResizeObserver(() => build())
    document.fonts.load(`900 100px "Big Shoulders Display"`).finally(() => {
      if (!alive) return
      build()
      ro.observe(title)
      title.classList.add('is-gl')
      raf = requestAnimationFrame(frame)
    })

    return () => {
      alive = false
      cancelAnimationFrame(raf)
      ro.disconnect()
    }
  }, [gl])

  const w = words.map((x, i) => <span key={i}><span className="w">{x}</span>{i < words.length - 1 ? ' ' : ''}</span>)
  return (
    <h1 ref={titleRef} className="fire">
      <span className="sr-only">{words.join(' ')}</span>
      {gl && <canvas ref={canvasRef} className="fire__gl" aria-hidden="true" />}
      <span className="fire__flame" aria-hidden="true">{w}</span>
      <span className="fire__core" aria-hidden="true">{w}</span>
    </h1>
  )
}
