import { FEST } from '../data/events'
import { ZONES } from '../data/site'
import type { Receipt } from '../lib/registration'
import { Icon, ICONS } from './icons'

export interface TicketData { name: string; people: number; receipt: Receipt | null }

const admits = (n: number) => (n > 1 ? `Admit ${n}` : 'Admit One')
const passLine = (r: Receipt | null) => (r?.saved ? `Pass no. ${r.passNo}` : 'Sample pass no. MM-0000')
const gateLine = (r: Receipt | null) => (r?.saved ? 'Show this at the gate' : 'Preview only, not valid for entry')

// Decorative stripes, as on the mockup. It does not encode the pass number.
const BARS = Array.from({ length: 50 }, (_, i) => [3, 5, 4, 6][(i * 7) % 4])

export function Ticket({ t }: { t: TicketData }) {
  return (
    <section className="card ticket" aria-label="Your ticket">
      <h2>{admits(t.people)}</h2>
      <p className="ticket__name">MART MELA</p>
      <p>{FEST.date} • {FEST.venue}</p>
      {t.name && <p className="ticket__who">{t.name}</p>}
      <ul>{ZONES.map((z) => <li key={z.key}><Icon k={z.key} />{z.name}</li>)}</ul>
      <div className="bars" aria-hidden="true">{BARS.map((w, i) => <span key={i} style={{ flexGrow: w }} />)}</div>
      <p>{passLine(t.receipt)}</p>
      <p>{gateLine(t.receipt)}</p>
    </section>
  )
}

/** Draws the same ticket on a canvas and downloads it, so phones can keep it in their gallery. */
export async function saveTicket(t: TicketData) {
  await Promise.all(['56px Rye', '400 30px "Baloo 2"', '800 60px "Baloo 2"'].map((f) => document.fonts.load(f)))
  const W = 900, H = 1300
  const c = document.createElement('canvas')
  c.width = W; c.height = H
  const x = c.getContext('2d')!
  const RED = '#c8102e', INK = '#3a1710'
  x.fillStyle = '#fff3dc'; x.fillRect(0, 0, W, H)
  x.beginPath(); x.roundRect(40, 40, W - 80, H - 80, 36)
  x.fillStyle = '#fffdf7'; x.fill()
  x.strokeStyle = RED; x.lineWidth = 6; x.setLineDash([16, 9]); x.stroke()

  x.textAlign = 'center'
  const line = (s: string, y: number, font: string, color = INK, cx = W / 2) => {
    x.font = font; x.fillStyle = color; x.fillText(s, cx, y, W - 160)
  }
  line(admits(t.people), 145, '56px Rye', '#11707a')
  line('MART MELA', 240, '800 68px "Baloo 2"')
  line(`${FEST.date} • ${FEST.venue}`, 300, '400 34px "Baloo 2"')
  if (t.name) line(t.name, 362, '700 38px "Baloo 2"')

  ZONES.forEach((z, i) => {
    const cx = i % 2 ? 630 : 270, top = 420 + Math.floor(i / 2) * 240
    x.save(); x.translate(cx - 64, top); x.scale(2, 2); x.fillStyle = RED
    ICONS[z.key].forEach((d) => x.fill(new Path2D(d), 'evenodd'))
    x.restore()
    line(z.name, top + 175, '400 30px "Baloo 2"', INK, cx)
  })

  const unit = (W - 200) / BARS.reduce((s, w) => s + w + 4, -4)
  let bx = 100
  x.fillStyle = INK
  for (const w of BARS) { x.fillRect(bx, 920, w * unit, 140); bx += (w + 4) * unit }
  line(passLine(t.receipt), 1125, '400 34px "Baloo 2"')
  line(gateLine(t.receipt), 1180, '400 34px "Baloo 2"')

  const a = document.createElement('a')
  a.href = c.toDataURL('image/png')
  a.download = 'mart-mela-ticket.png'
  a.click()
}
