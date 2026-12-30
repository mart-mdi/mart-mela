// Keeps the page and its code on the phone, so saved passes open without internet.
// Everything else (videos, pictures, the database) goes straight to the network as before.
const KEEP = 'mela-page-1'
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))

// the page sends the files it is running on; older versions are dropped
self.addEventListener('message', (e) => e.waitUntil((async () => {
  if (!Array.isArray(e.data)) return
  const c = await caches.open(KEEP), want = new Set(e.data)
  const home = await fetch('./', { cache: 'no-cache' }).catch(() => null)
  if (!home?.ok) return
  await Promise.all([c.put('./', home), ...e.data.map(async (u) => { if (!(await c.match(u))) await c.add(u).catch(() => {}) })])
  for (const r of await c.keys()) if (r.url !== new URL('./', self.registration.scope).href && !want.has(r.url)) await c.delete(r)
})()))

self.addEventListener('fetch', (e) => {
  const r = e.request
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return
  if (r.mode === 'navigate') {
    // a jammed network is worse than none: after 4 seconds, use the kept page
    const kept = () => caches.match('./', { cacheName: KEEP })
    e.respondWith((async () => {
      const net = fetch(r), late = new Promise((ok) => setTimeout(ok, 4000)).then(kept)
      try { return (await Promise.race([net, late])) ?? (await net) } catch { return (await kept()) ?? Response.error() }
    })())
  } else if (['script', 'style', 'font'].includes(r.destination)) {
    e.respondWith(caches.match(r.url, { cacheName: KEEP }).then((hit) => hit ?? fetch(r)))
  }
})
