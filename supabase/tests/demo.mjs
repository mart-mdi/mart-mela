// The site against a real local Postgres, no Supabase or Google needed: npm run demo
// Sign-in is a list of made-up people. Everything is thrown away when it stops.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { createServer as http } from 'node:http'
import { join } from 'node:path'
import pg from 'pg'
import { createServer as vite } from 'vite'
import { as, startPg } from './pg.mjs'
import { send as sendPush } from '../functions/push/index.ts'

const { db, conn, stop } = await startPg(54392)
const pool = new pg.Pool({ ...conn, max: 10 })
await db.query(readFileSync(join(import.meta.dirname, '..', 'demo-seed.sql'), 'utf8'))
await db.query(`insert into admins values ('desk@mdi.ac.in', true), ('meera@mdi.ac.in', false); insert into testers values ('asha@mdi.ac.in'), ('ravi@mdi.ac.in'), ('meera@mdi.ac.in');
  update settings set upi_id = 'demo@upi', upi_name = 'MART demo'`)
// made-up bookings, so the desk looks like a busy day
await db.query(`
  insert into bookings (event_id, slot_id, name, roll_no, phone, email, amount, status, hold_until, utr)
  select s.event_id, s.id, (array['Asha','Kabir','Nisha','Rohan','Tara','Vikram','Meher','Arjun'])[1 + (n * 7 + s.id) % 8] || ' ' || (array['Rao','Mehta','Das','Iyer','Khan','Bose','Gill'])[1 + (n * 3 + s.id) % 7],
    'DEMO' || s.id || '-' || n, '90000' || lpad((s.id * 100 + n)::text, 5, '0'), 'demo' || s.id || '-' || n || '@mdi.ac.in', e.price,
    case when n > s.capacity then 'waitlist' when e.price > 0 and n % 6 = 0 then 'review' else 'confirmed' end, null,
    case when e.price > 0 and n <= s.capacity then lpad((s.id * 1000 + n)::text, 12, '4') end
  from (select 1) o, slots s join events e on e.id = s.event_id cross join generate_series(1, 26) n
  where e.opens_at <= now() and n <= s.capacity * (1.35 - s.sort * 0.22)`)
await db.query(`update bookings b set checked_in_at = now(), checked_in_by = 'meera@mdi.ac.in' from slots s where s.id = b.slot_id and s.sort = 1 and b.status = 'confirmed' and b.seq % 4 <> 0`)
setInterval(() => db.query('select sweep()').catch(() => {}), 10_000)

const uid = (email) => { const h = createHash('md5').update(email).digest('hex'); return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}` }
const shots = new Map()
http(async (req, res) => {
  const send = (code, body, type = 'application/json') => { res.writeHead(code, { 'content-type': type, 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }); res.end(body) }
  if (req.method === 'OPTIONS') return send(204)
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname)
  if (req.method === 'GET') return send(shots.has(path) ? 200 : 404, shots.get(path), 'image/jpeg')
  const chunks = []; for await (const c of req) chunks.push(c)
  const body = Buffer.concat(chunks)
  if (path.startsWith('/rest/v1/rpc/push_')) { // the notification sender, which has its own secret
    const p = JSON.parse(body.toString()), k = Object.keys(p)
    try { return send(200, JSON.stringify((await pool.query(`select ${path.slice(13)}(${k.map((n, i) => `${n} => $${i + 1}`).join(', ')}) j`, Object.values(p))).rows[0].j || null)) } catch (e) { return send(400, JSON.stringify({ message: e.message })) }
  }
  const email = req.headers['x-user'], who = { sub: uid(email), email, app_metadata: { provider: 'google' } }
  try {
    await db.query('insert into auth.users values ($1) on conflict do nothing', [who.sub])
    if (path === '/uid') return send(200, JSON.stringify({ uid: who.sub }))
    if (path.startsWith('/shot/')) {
      await as(pool, who, `insert into storage.objects (bucket_id, name) values ('payments', $1)`, [path.slice(6)])
      shots.set(path, body); return send(200, '{}')
    }
    const fn = path.slice(5), args = JSON.parse(body.toString() || '{}'), names = Object.keys(args)
    if (![fn, ...names].every((n) => /^[a-z0-9_]+$/.test(n))) return send(400, '{}')
    const out = await as(pool, who, `select ${fn}(${names.map((n, i) => `${n} => $${i + 1}`).join(', ')})`, Object.values(args).map((v) => (Array.isArray(v) ? JSON.stringify(v) : v))) // pg would send a list as a Postgres array
    send(200, JSON.stringify(out ?? null))
  } catch (e) { send(400, JSON.stringify({ message: e.message })) }
}).listen(5182, 'localhost')

process.env.VITE_LOCAL_DB = 'http://localhost:5182'
const site = await vite({ server: { port: 5181, strictPort: true } })
await site.listen()
// what pg_cron does on Supabase, only more often
const { rows: [{ secret }] } = await db.query('select secret from push_config')
const beat = async () => { try { await pool.query('select sweep(), reminders()'); await sendPush('http://localhost:5182', 'demo', secret) } catch (e) { console.error('sender', e.message) } }
await beat(); setInterval(beat, 10_000)
console.log('demo ready on http://localhost:5181/#/book')
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, async () => { await site.close(); await pool.end(); await stop(); process.exit(0) })
