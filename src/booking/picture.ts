import { passLink, qrPath } from './Qr'
import type { SavedPass } from './saved'

/** Draws a pass as a picture and hands it to the phone: its share sheet where there is one, a download elsewhere. */
export async function savePicture(p: SavedPass, name: string, roll: string) {
  await Promise.all(['900 120px "Big Shoulders Display"', '600 44px Barlow'].map((f) => document.fonts.load(f)))
  const W = 1080, H = 1620, c = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = c.getContext('2d')!
  const line = (t: string, y: number, size: number, font: string, color: string) => {
    x.fillStyle = color; x.textAlign = 'center'
    do { x.font = font.replace('$', String(size)); size -= 4 } while (x.measureText(t).width > W - 160 && size > 24)
    x.fillText(t, W / 2, y)
  }
  const big = '900 $px "Big Shoulders Display"', text = '600 $px Barlow'
  x.fillStyle = '#0d0a12'; x.fillRect(0, 0, W, H)
  x.fillStyle = '#ffd52e'; x.fillRect(0, 0, W, 400)
  line('MART MELA · SAT 16 JAN 2027', 90, 44, text, '#0d0a12')
  line(p.event.toUpperCase(), 245, 150, big, '#0d0a12')
  line(p.slot.toUpperCase(), 350, 84, big, '#0d0a12')
  const { d, n } = qrPath(passLink(p.code)), k = Math.floor(760 / (n + 8)), size = k * (n + 8), left = (W - size) / 2
  x.fillStyle = '#fff'; x.fillRect(left, 460, size, size)
  x.save(); x.translate(left + 4 * k, 460 + 4 * k); x.scale(k, k); x.fillStyle = '#000'; x.fill(new Path2D(d)); x.restore()
  line(p.code, 1370, 130, big, '#ffd52e')
  line(name, 1460, 54, text, '#fff6ec'); line(roll, 1530, 44, text, '#e6d7e8')
  const blob = await new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('The picture could not be made. Take a screenshot instead.'))), 'image/png'))
  const file = new File([blob], `mela-pass-${p.code}.png`, { type: 'image/png' })
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file] }).catch((e: Error) => { if (e.name !== 'AbortError') throw new Error('The picture could not be shared. Take a screenshot instead.') })
    return
  }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: file.name })
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10_000)
}
