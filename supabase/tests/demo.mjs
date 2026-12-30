// The site against a real local Postgres, no Supabase or Google needed: npm run demo
// Sign-in is a list of made-up people. Everything is thrown away when it stops.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { createServer as http } from 'node:http'
import { join } from 'node:path'
import pg from 'pg'
import { createServer as vite } from 'vite'
import { as, startPg } from './pg.mjs'

const { db, conn, stop } = await startPg(54392)
const pool = new pg.Pool({ ...conn, max: 10 })
await db.query(readFileSync(join(import.meta.dirname, '..', 'demo-seed.sql'), 'utf8'))
await db.query(`insert into admins values ('desk@mdi.ac.in', true), ('meera@mdi.ac.in', false); insert into testers values ('asha@mdi.ac.in'), ('ravi@mdi.ac.in'), ('meera@mdi.ac.in');
  update settings set upi_id = 'demo@upi', upi_name = 'MART demo'`)
setInterval(() => db.query('select sweep()').catch(() => {}), 10_000)

const uid = (email) => { const h = createHash('md5').update(email).digest('hex'); return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}` }
const shots = new Map()
http(async (req, res) => {
  const send = (code, body, type = 'application/json') => { res.writeHead(code, { 'content-type': type, 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }); res.end(body) }
  if (req.method === 'OPTIONS') return send(204)
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname)
  if (req.method === 'GET') return send(shots.has(path) ? 200 : 404, shots.get(path), 'image/jpeg')
  const chunks = []; for await (const c of req) chunks.push(c)
  const body = Buffer.concat(chunks), email = req.headers['x-user'], who = { sub: uid(email), email, app_metadata: { provider: 'google' } }
  try {
    await db.query('insert into auth.users values ($1) on conflict do nothing', [who.sub])
    if (path === '/uid') return send(200, JSON.stringify({ uid: who.sub }))
    if (path.startsWith('/shot/')) {
      await as(pool, who, `insert into storage.objects (bucket_id, name) values ('payments', $1)`, [path.slice(6)])
      shots.set(path, body); return send(200, '{}')
    }
    const fn = path.slice(5), args = JSON.parse(body.toString() || '{}'), names = Object.keys(args)
    if (![fn, ...names].every((n) => /^[a-z_]+$/.test(n))) return send(400, '{}')
    const out = await as(pool, who, `select ${fn}(${names.map((n, i) => `${n} => $${i + 1}`).join(', ')})`, Object.values(args))
    send(200, JSON.stringify(out ?? null))
  } catch (e) { send(400, JSON.stringify({ message: e.message })) }
}).listen(5182, 'localhost')

process.env.VITE_LOCAL_DB = 'http://localhost:5182'
const site = await vite({ server: { port: 5181, strictPort: true } })
await site.listen()
console.log('demo ready on http://localhost:5181/#/book')
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, async () => { await site.close(); await pool.end(); await stop(); process.exit(0) })
