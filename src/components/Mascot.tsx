import { useEffect, useRef, type ReactNode } from 'react'

const INK = '#0d0a12', CHALK = '#fff6ec', PINK = '#ff6a88', SEA = '#3fd2ff', TAPE = '#ffd52e'

/** Two blinking eyes, a smile and pink cheeks, centred on x, y. */
const Face = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <g className="m-blink" fill={CHALK}><ellipse cx="-15" rx="6" ry="8" /><ellipse cx="15" rx="6" ry="8" /></g>
    <path d="M-8 11q8 9 16 0" fill="none" stroke={CHALK} strokeWidth="4.5" strokeLinecap="round" />
    <circle cx="-28" cy="9" r="5" fill={PINK} /><circle cx="28" cy="9" r="5" fill={PINK} />
  </g>
)

const ART = {
  bag: (
    <>
      <g stroke={INK} strokeWidth="5" strokeLinejoin="round">
        <g className="m-pop"><path d="M66 48l38-8 10 70-38 6z" fill={PINK} /><path d="M72 70l37-7" /></g>
        <g className="m-pop m-2"><path d="M112 40h18v18l8 14v44h-34V72l8-14z" fill={SEA} /><path d="M104 84h34" /></g>
        <g className="m-pop m-3"><path d="M150 52l9-18 9 18v60h-18z" fill={CHALK} /><path d="M150 54h18" /></g>
      </g>
      <g className="m-hop"><path d="M52 104h136l-10 112H62z" fill={INK} /><path d="M92 122V98a28 28 0 0 1 56 0v24" fill="none" stroke={CHALK} strokeWidth="6" strokeLinecap="round" /><Face x={120} y={162} /></g>
    </>
  ),
  hoodie: (
    <g className="m-swing">
      <path d="M120 52V34q0-12 11-12t11 10M62 82l58-32 58 32" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      <path d="M78 82q0-38 42-38t42 38l12 8 38 66-28 16-16-28v72H72v-72l-16 28-28-16 38-66z" fill={INK} strokeLinejoin="round" />
      <Face x={120} y={78} />
      <path d="M108 108v26M132 108v20" stroke={CHALK} strokeWidth="4" strokeLinecap="round" />
      <text x="120" y="172" textAnchor="middle" fill={TAPE} fontSize="38" fontWeight="900" style={{ fontFamily: 'var(--display)' }}>MDI</text>
      <path d="M92 212l8-26h40l8 26" fill="none" stroke={CHALK} strokeWidth="4" strokeLinejoin="round" />
    </g>
  ),
  bed: (
    <>
      <g fill={INK} fontWeight="900" style={{ fontFamily: 'var(--display)' }}>
        <text className="m-z" x="104" y="92" fontSize="30">Z</text><text className="m-z m-2" x="126" y="68" fontSize="40">Z</text><text className="m-z m-3" x="154" y="40" fontSize="52">Z</text>
      </g>
      <g className="m-breathe"><path d="M92 166q4-52 62-52t62 52z" fill={PINK} stroke={INK} strokeWidth="6" strokeLinejoin="round" /><path d="M126 120q-8 20-8 44M164 116q6 22 4 48" stroke={INK} strokeWidth="4" fill="none" /></g>
      <circle cx="72" cy="138" r="27" fill={CHALK} stroke={INK} strokeWidth="6" />
      <path d="M46 128q8-34 40-28l-8 18q-18-2-32 10z" fill={INK} /><circle cx="90" cy="100" r="8" fill={TAPE} stroke={INK} strokeWidth="4" />
      <path d="M56 140q6 6 12 0M78 140q6 6 12 0M68 152q5 4 10 0" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      <path d="M22 96v116M218 146v66" stroke={INK} strokeWidth="14" strokeLinecap="round" />
      <rect x="22" y="164" width="196" height="30" rx="8" fill={INK} /><path d="M40 179h160" stroke={CHALK} strokeWidth="4" strokeDasharray="10 12" strokeLinecap="round" />
    </>
  ),
  cap: (
    <>
      <g stroke={INK} strokeWidth="4">
        <rect className="m-bit" x="34" y="40" width="16" height="16" fill={PINK} /><circle className="m-bit m-2" cx="198" cy="48" r="9" fill={SEA} /><rect className="m-bit m-3" x="112" y="14" width="14" height="22" fill={CHALK} />
        <circle className="m-bit m-3" cx="26" cy="172" r="8" fill={TAPE} /><rect className="m-bit m-2" x="200" y="178" width="14" height="20" fill={PINK} /><circle className="m-bit" cx="76" cy="212" r="7" fill={CHALK} />
      </g>
      <g className="m-toss">
        <path d="M66 112v52q54 36 108 0v-52z" fill={INK} /><Face x={120} y={156} />
        <path d="M120 60l98 40-98 40-98-40z" fill={INK} stroke={CHALK} strokeWidth="4" strokeLinejoin="round" />
        <g className="m-tassel"><path d="M120 100l74 12v40" fill="none" stroke={TAPE} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" /><path d="M186 148h16l4 28h-24z" fill={TAPE} stroke={INK} strokeWidth="4" strokeLinejoin="round" /></g>
      </g>
    </>
  ),
  gavel: (
    <>
      <path className="m-hit" d="M34 176L12 166M40 150L22 130M144 176l20-8" stroke={PINK} strokeWidth="8" strokeLinecap="round" />
      <path className="m-squash" d="M34 192h116l12 26H22z" fill={INK} strokeLinejoin="round" />
      <g className="m-bang">
        <rect x="126" y="140" width="104" height="17" rx="8.5" fill={INK} />
        <rect x="42" y="106" width="100" height="84" rx="12" fill={INK} /><path d="M42 120h100M42 176h100" stroke={TAPE} strokeWidth="6" />
        <Face x={92} y={144} />
      </g>
    </>
  ),
} satisfies Record<string, ReactNode>

export type MascotName = keyof typeof ART

/** A small ink character that lives on a poster. It only moves while it is on screen. */
export function Mascot({ name }: { name: MascotName }) {
  const ref = useRef<SVGSVGElement>(null)
  useEffect(() => {
    const el = ref.current!
    const io = new IntersectionObserver(([e]) => el.classList.toggle('is-on', e.isIntersecting))
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return <svg ref={ref} className={`mascot mascot--${name}`} viewBox="0 0 240 240" aria-hidden="true">{ART[name]}</svg>
}
