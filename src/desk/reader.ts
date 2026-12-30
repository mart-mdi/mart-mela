type Read = (v: HTMLVideoElement) => Promise<string | null>
interface Detector { detect(v: HTMLVideoElement): Promise<{ rawValue: string }[]> }
type DetectorClass = { new (o: { formats: string[] }): Detector; getSupportedFormats(): Promise<string[]> }

/** Reads QR codes from the camera: the phone's own reader where there is one, a small library elsewhere (iPhones). */
export async function makeReader(): Promise<Read> {
  const D = (window as unknown as { BarcodeDetector?: DetectorClass }).BarcodeDetector
  if (D && (await D.getSupportedFormats().catch(() => [] as string[])).includes('qr_code')) {
    const d = new D({ formats: ['qr_code'] })
    return async (v) => (await d.detect(v))[0]?.rawValue ?? null
  }
  const { default: jsQR } = await import('jsqr')
  const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true })!
  return async (v) => {
    const k = Math.min(1, 640 / Math.max(v.videoWidth, v.videoHeight))
    c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k)
    if (!c.width || !c.height) return null
    x.drawImage(v, 0, 0, c.width, c.height)
    return jsQR(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: 'dontInvert' })?.data ?? null
  }
}
/** The pass code inside a scanned link, or null for any other QR code. */
export const passCode = (t: string) => /[?&]c=([0-9a-f]{8})(?![0-9a-z])/i.exec(t)?.[1].toUpperCase() ?? null
