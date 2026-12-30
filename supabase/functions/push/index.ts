// Sends queued notices to phones. pg_cron calls it when something is waiting (see supabase/cloud.sql).
// No secrets in here or in its settings: the caller's secret opens the queue, and the signing key is
// made on the first run and kept in the database. Web standards only, so it runs in Deno and in Node.

const enc = new TextEncoder()
const b64 = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b as ArrayBuffer))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const un64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
const join = (...p: Uint8Array[]) => { const o = new Uint8Array(p.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of p) { o.set(x, i); i += x.length } return o }
const EC = { name: 'ECDH', namedCurve: 'P-256' }, SIGN = { name: 'ECDSA', namedCurve: 'P-256' }

async function hkdf(salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, bytes: number) {
  const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits'])
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, k, bytes * 8))
}

/** RFC 8291: only the phone that subscribed can read the message. `fixed` is for the RFC's test case. */
export async function seal(text: string, p256dh: string, auth: string, fixed?: { keys: CryptoKeyPair; salt: Uint8Array }) {
  const phone = un64(p256dh), salt = fixed?.salt ?? crypto.getRandomValues(new Uint8Array(16))
  const keys = fixed?.keys ?? await crypto.subtle.generateKey(EC, true, ['deriveBits']) as CryptoKeyPair
  const mine = new Uint8Array(await crypto.subtle.exportKey('raw', keys.publicKey))
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', phone, EC, false, []) }, keys.privateKey, 256))
  const ikm = await hkdf(un64(auth), shared, join(enc.encode('WebPush: info\0'), phone, mine), 32)
  const key = await crypto.subtle.importKey('raw', await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['encrypt'])
  const iv = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12)
  const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, join(enc.encode(text), new Uint8Array([2]))))
  return join(salt, new Uint8Array([0, 0, 16, 0, 65]), mine, body)
}

interface Keys { public: string | null; private: JsonWebKey }
interface Notice { id: number; title: string; body: string; tag: string; ttl: number; to: { endpoint: string; p256dh: string; auth: string }[] }

export async function send(base: string, apikey: string, secret: string) {
  const rpc = async (fn: string, args: Record<string, unknown> = {}) => {
    const r = await fetch(`${base}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey, 'content-type': 'application/json' }, body: JSON.stringify({ p_secret: secret, ...args }) })
    if (!r.ok) throw new Error(`${fn}: ${r.status} ${await r.text()}`)
    return r.status === 204 ? null : r.json()
  }
  let keys: Keys = await rpc('push_keys')
  if (!keys.public) {
    const k = await crypto.subtle.generateKey(SIGN, true, ['sign', 'verify']) as CryptoKeyPair
    keys = await rpc('push_keys', { p_public: b64(await crypto.subtle.exportKey('raw', k.publicKey)), p_private: await crypto.subtle.exportKey('jwk', k.privateKey) })
  }
  const list: Notice[] = await rpc('push_next', { p_limit: 250 })
  if (!list.length) return { sent: 0, failed: 0 }

  const signer = await crypto.subtle.importKey('jwk', keys.private, SIGN, false, ['sign']), passes = new Map<string, Promise<string>>()
  const pass = (origin: string) => { // one signature per push service, good for the whole batch
    if (!passes.has(origin)) passes.set(origin, (async () => {
      const head = `${b64(enc.encode('{"typ":"JWT","alg":"ES256"}'))}.${b64(enc.encode(JSON.stringify({ aud: origin, exp: Math.floor(Date.now() / 1000) + 43_200, sub: 'https://mart-mdi.github.io/mart-mela/' })))}`
      return `vapid t=${head}.${b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, signer, enc.encode(head)))}, k=${keys.public}`
    })())
    return passes.get(origin)!
  }

  const done: number[] = [], gone: string[] = []; let failed = 0
  const one = async (n: Notice) => {
    const ok = await Promise.all(n.to.map(async (t) => {
      try {
        const r = await fetch(t.endpoint, {
          method: 'POST', signal: AbortSignal.timeout(10_000),
          headers: { authorization: await pass(new URL(t.endpoint).origin), ttl: String(n.ttl), urgency: 'high', 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream' },
          body: await seal(JSON.stringify({ title: n.title, body: n.body, tag: n.tag }), t.p256dh, t.auth),
        })
        await r.body?.cancel()
        if (r.status === 404 || r.status === 410) { gone.push(t.endpoint); return true }
        if (!r.ok) console.error('push refused', new URL(t.endpoint).host, r.status)
        return r.ok
      } catch (e) { console.error('push failed', new URL(t.endpoint).host, (e as Error).name); return false }
    }))
    // one phone reached is enough: trying again would buzz it twice
    if (!n.to.length || ok.some(Boolean)) done.push(n.id); else failed++
  }
  const queue = [...list]
  await Promise.all(Array.from({ length: 40 }, async () => { for (let n = queue.shift(); n; n = queue.shift()) await one(n) }))
  await rpc('push_done', { p_ids: done, p_gone: gone })
  return { sent: done.length, failed }
}

const deno = (globalThis as { Deno?: { serve: (h: (r: Request) => Promise<Response>) => void; env: { get: (k: string) => string | undefined } } }).Deno
deno?.serve(async (r) => {
  const secret = r.headers.get('x-mela-secret'), apikey = r.headers.get('apikey')
  if (!secret || !apikey) return new Response('no', { status: 401 })
  try { return Response.json(await send(deno.env.get('SUPABASE_URL')!, apikey, secret)) } catch (e) {
    console.error(e); return new Response('failed', { status: String(e).includes('not_sender') ? 401 : 500 })
  }
})
