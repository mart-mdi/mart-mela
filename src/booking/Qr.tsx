import qrcode from 'qrcode-generator'
import { useMemo } from 'react'

/** What a pass's QR code opens: the desk, with this pass ready to check in. */
export const passLink = (code: string) => `${location.origin}${location.pathname}#/desk?c=${code}`
export const qrPath = (text: string) => {
  const q = qrcode(0, 'M'); q.addData(text); q.make()
  const n = q.getModuleCount(); let d = ''
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`
  return { d, n }
}
export function Qr({ text, label }: { text: string; label: string }) {
  const { d, n } = useMemo(() => qrPath(text), [text])
  return <svg className="qr" viewBox={`-3 -3 ${n + 6} ${n + 6}`} role="img" aria-label={label} shapeRendering="crispEdges"><path fill="#fff" d={`M-3-3h${n + 6}v${n + 6}h-${n + 6}z`} /><path fill="#000" d={d} /></svg>
}
