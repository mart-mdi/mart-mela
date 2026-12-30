// Runs the real migration on a real Postgres (many connections, real locks) and checks two things:
// the rules, and that 1,000 students tapping at once can never overbook a slot.
//   npm run test:db
import pg from 'pg'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { spawn } from 'node:child_process'
import { createServer } from 'node:net'
import { as as call, startPg } from './pg.mjs'

let pool, db
const person = (n, email = `s${n}@mdi.ac.in`, provider = 'google') => ({ sub: randomUUID(), email, roll: `R${n}`, app_metadata: { provider } })

const as = (who, sql, args) => call(pool, who, sql, args)
const claim = (w, slot) => as(w, 'select claim($1)', [slot])
const refuse = (p, msg) => assert.rejects(p, (e) => { assert.match(e.message, msg); return true })
async function enrol(list) {
  await db.query('insert into auth.users select unnest($1::uuid[])', [list.map((p) => p.sub)])
  await db.query(`insert into profiles select * from unnest($1::uuid[], $2::text[], $3::text[], $4::text[], $5::text[])`,
    [list.map((p) => p.sub), list.map((p) => p.email), list.map((p) => `Student ${p.roll}`), list.map((p) => p.roll), list.map(() => '9876543210')])
}
async function event(id, price, caps, opens = "now() - interval '1 minute'") {
  await db.query(`insert into events (id, name, price, opens_at) values ($1, $1, $2, ${opens})`, [id, price])
  const out = []
  for (const [i, c] of caps.entries()) out.push((await db.query('insert into slots (event_id, label, capacity) values ($1, $2, $3) returning id', [id, `Slot ${i + 1}`, c])).rows[0].id)
  return out
}
const taken = async (slot) => (await db.query(`select count(*)::int n from bookings where slot_id = $1 and status in ('held','review','confirmed')`, [slot])).rows[0].n
const pct = (a, p) => Math.round(a.sort((x, y) => x - y)[Math.floor((a.length - 1) * p)])

async function rules() {
  const [a, b, c] = [person('a1'), person('a2'), person('a3')]
  const admin = person('adm', 'mart@mdi.ac.in'), gmail = person('g', 'x@gmail.com'), fake = person('f', 's9@mdi.ac.in', 'email')
  await enrol([a, b, c, gmail, fake])
  await db.query(`insert into admins values ('mart@mdi.ac.in', true)`)
  const [free] = await event('free', 0, [1]), [paid] = await event('paid', 150, [1]), [later] = await event('later', 0, [5], "now() + interval '1 hour'")
  const [locked] = await event('locked', 0, [5], 'null')

  // demo mode: testers only
  assert.deepEqual(await as(a, 'select my_state()'), { allowed: false })
  await refuse(claim(a, free), /not_allowed/)
  await as(admin, 'select admin_tester($1, true)', [a.email.toUpperCase()])
  assert.equal((await as(a, 'select my_state()')).allowed, true)
  await db.query('update settings set open_to_all = true')
  await refuse(claim(gmail, free), /not_allowed/)
  await refuse(claim(fake, free), /not_allowed/)
  await refuse(as(null, 'select claim($1)', [free]), /permission denied/)
  for (const t of ['bookings', 'profiles', 'events', 'slots', 'testers', 'admins', 'settings'])
    await refuse(as(a, `select * from ${t}`), /permission denied/)
  await refuse(as(a, 'select admin_state()'), /not_admin/)
  await refuse(as(a, 'select admin_add($1, $2, $3, $4)', [free, 'x', 'y', '']), /not_admin/)
  await refuse(as(a, 'select sweep()'), /permission denied/)
  await refuse(as(a, 'select _settle($1)', [free]), /permission denied/)

  // opening time
  await refuse(claim(a, later), /not_open/); await refuse(claim(a, locked), /not_open/)

  // free: seat, waitlist, second tap, cancel moves the waitlist up
  const first = await claim(a, free)
  assert.equal(first.status, 'confirmed'); assert.equal((await claim(a, free)).id, first.id)
  const w = await claim(b, free); assert.equal(w.status, 'waitlist'); assert.equal(w.ahead, 0)
  assert.equal((await claim(c, free)).ahead, 1)
  await refuse(as(b, 'select cancel_booking($1)', [first.id]), /no_booking/)
  await as(a, 'select cancel_booking($1)', [first.id])
  assert.equal((await claim(b, free)).status, 'confirmed'); assert.equal((await claim(c, free)).status, 'waitlist')

  // paid: held, payment, review, confirm
  const h = await claim(a, paid); assert.equal(h.status, 'held'); assert.equal(h.amount, 150)
  assert.equal((await claim(b, paid)).status, 'waitlist')
  const shot = `${a.sub}/p.jpg`
  await refuse(as(a, 'select submit_payment($1, $2, $3)', [h.id, '123', shot]), /bad_utr/)
  await refuse(as(a, 'select submit_payment($1, $2, $3)', [h.id, '123456789012', shot]), /no_screenshot/)
  await refuse(as(a, `insert into storage.objects (bucket_id, name) values ('payments', '${b.sub}/x.jpg')`), /row-level security/)
  await db.query(`insert into storage.objects (bucket_id, name) values ('payments', $1)`, [shot])
  assert.equal((await as(a, 'select submit_payment($1, $2, $3)', [h.id, '123456789012', shot])).status, 'review')
  await refuse(as(a, 'select cancel_booking($1)', [h.id]), /ask_mart/)
  await as(admin, 'select admin_decide($1, $2)', [h.id, 'rejected'])
  const up = await claim(b, paid); assert.equal(up.status, 'held', 'a rejected payment hands the seat to the waitlist')

  // a hold that runs out goes to the next person, and frees its owner to book again
  await db.query(`update bookings set hold_until = now() - interval '1 second' where id = $1`, [up.id])
  await claim(c, paid); assert.equal(await taken(paid), 1)
  assert.equal((await claim(b, paid)).status, 'waitlist')

  // by hand, capacity change, check-in
  await refuse(as(admin, 'select admin_add($1, $2, $3, $4)', [free, 'Alum One', 'AL1', '']), /full/)
  await as(admin, 'select admin_save_slot($1, $2, $3, $4)', ['free', free, 'Slot 1', 3])
  assert.equal((await claim(c, free)).status, 'confirmed', 'raising capacity moves the waitlist up')
  const al = await as(admin, 'select admin_add($1, $2, $3, $4)', [free, 'Alum One', 'al 1', ''])
  await refuse(as(admin, 'select admin_add($1, $2, $3, $4)', [later, 'S', 'R1', '']).then(() => as(admin, 'select admin_add($1, $2, $3, $4)', [later, 'S', 'R1', ''])), /already_booked/)
  assert.equal((await as(admin, 'select admin_check_in($1)', [al.code])).ok, true)
  assert.equal((await as(admin, 'select admin_check_in($1)', [al.code])).ok, false, 'a pass works once')
  // desk edits
  await refuse(as(a, 'select admin_save_payment($1, $2)', ['me@upi', 'Me']), /not_lead/)
  await refuse(as(a, 'select admin_remove_event($1)', ['locked']), /not_lead/)
  await refuse(as(admin, 'select admin_save_payment($1, $2)', ['not a upi', 'MART']), /bad_upi/)
  await as(admin, 'select admin_save_payment($1, $2)', ['mart@upi', 'MART'])
  assert.deepEqual((await as(a, 'select my_state()')).upi, { id: 'mart@upi', name: 'MART' })
  await refuse(as(admin, 'select admin_remove_slot($1)', [free]), /has_bookings/)
  await refuse(as(admin, 'select admin_remove_event($1)', ['paid']), /has_bookings/)
  await as(admin, 'select admin_remove_event($1)', ['locked'])
  await refuse(claim(a, locked), /no_slot/)

  // review fixes
  const [r1, r2] = [person('Z1'), person('Z2')]; await enrol([r1, r2])
  const [hand] = await event('hand', 0, [5]), [fee] = await event('fee', 100, [5])
  await as(admin, 'select admin_add($1, $2, $3, $4)', [hand, 'By Hand', 'rz1', ''])
  await refuse(claim(r1, hand), /already_booked/) // never someone else's pass
  const f = await claim(r2, fee)
  await db.query(`insert into storage.objects (bucket_id, name) values ('payments', $1)`, [`${r2.sub}/p.jpg`])
  await refuse(as(r2, 'select submit_payment($1, null, $2)', [f.id, `${r2.sub}/p.jpg`]), /bad_utr/)
  await refuse(as(admin, 'select admin_save_event($1)', [{ id: 'fee', name: 'Fee', price: 0, is_new: true }]), /event_exists/)
  await as(admin, 'select admin_save_event($1)', [{ id: 'fee', name: 'Fee', price: 100, opens_at: '2026-01-01', promote_minutes: 30 }])
  await as(admin, 'select admin_save_event($1)', [{ id: 'fee', name: 'Fee', price: 100, opens_at: '2026-01-01' }])
  assert.equal((await db.query(`select promote_minutes n from events where id = 'fee'`)).rows[0].n, 30)
  await refuse(as(r1, 'select admin_fix_roll($1, $2)', ['RZ2', 'RZ9']), /not_admin/)
  await refuse(as(admin, 'select admin_fix_roll($1, $2)', ['nobody', 'RZ9']), /no_roll/)
  await refuse(as(admin, 'select admin_fix_roll($1, $2)', ['RZ2', 'rz1']), /roll_taken/)
  await as(admin, 'select admin_fix_roll($1, $2)', ['rz2', 'rz 9'])
  const moved = await as(r2, 'select my_state()'); assert.equal(moved.profile.roll, 'RZ9')
  assert.equal((await claim(r2, fee)).id, f.id, 'a corrected roll number keeps the booking')
  // the sweep skips a busy slot instead of freezing the rest behind it
  const [q1, q2] = await event('sweep', 0, [0, 0]); await claim(r1, q1); await claim(r2, q2)
  const busy = await pool.connect(); await busy.query('begin'); await busy.query('select 1 from slots where id = $1 for update', [q2])
  await db.query(`set lock_timeout = '500ms'`); await db.query('select sweep()'); await db.query('reset lock_timeout')
  await busy.query('commit'); busy.release()
  // my passes: one MART added for my email is mine; one for my roll number alone is not
  const m1 = person('M1'); await enrol([m1])
  const [gift, gift2] = await event('gift', 0, [5, 5])
  const given = await as(admin, 'select admin_add($1, $2, $3, $4, $5)', [gift, 'M One', 'RM1', '', ' SM1@mdi.ac.in'])
  const mine = (await as(m1, 'select my_state()')).bookings; assert.equal(mine.length, 1); assert.equal(mine[0].by_mart, true)
  assert.equal((await claim(m1, gift2)).id, given.id, 'no second seat on top of the one MART gave')
  assert.equal((await as(r1, 'select my_state()')).bookings.some((b) => b.event === 'hand'), false)
  await refuse(as(m1, 'select cancel_booking($1)', [given.id]), /no_booking/)
  await as(admin, 'select admin_decide($1, $2)', [given.id, 'cancelled'])
  assert.equal((await as(m1, 'select my_state()')).bookings[0].status, 'cancelled', 'told that MART cancelled it')
  const own = await claim(m1, gift); assert.equal(own.status, 'confirmed'); await as(m1, 'select cancel_booking($1)', [own.id])
  assert.equal((await as(m1, 'select my_state()')).bookings.some((b) => b.id === own.id), false, 'my own cancellation needs no notice')
  // live: reminders and booking news reach only phones that asked, once each
  const n1 = person('N1'), n2 = person('N2'), n3 = person('N3'); await enrol([n1, n2, n3])
  const [only] = await event('news', 0, [1]), K = 'B'.repeat(87), A = 'a'.repeat(22), at = (n) => `https://fcm.googleapis.com/fcm/send/${n}`
  await as(n1, 'select push_on($1, $2, $3)', [at('n1'), K, A]); await as(n2, 'select push_on($1, $2, $3)', [at('n2'), K, A])
  await refuse(as(n1, 'select push_on($1, $2, $3)', ['https://evil.example/fcm.googleapis.com/', K, A]), /push_unknown/)
  const seat = await claim(n1, only); assert.equal((await claim(n2, only)).status, 'waitlist')
  await as(n1, 'select cancel_booking($1)', [seat.id])
  const { rows: [{ secret }] } = await pool.query('select secret from push_config')
  const next = async (k = secret) => (await pool.query('select push_next($1, 50) j', [k])).rows[0].j
  await refuse(next('guess'), /not_sender/)
  const batch = await next(); assert.deepEqual(batch.map((n) => [/^MART Mela: .+ confirmed$/.test(n.title), n.to[0].endpoint]), [[true, at('n2')]], 'n1 cancelled it themselves, so only n2 hears')
  assert.match(batch[0].body, /^You moved up from the waitlist to .+ Your pass is in My passes\.$/)
  assert.equal((await next()).length, 0, 'never handed out twice')
  await pool.query('select push_done($1, $2, $3)', [secret, batch.map((n) => n.id), []])
  await as(admin, `select admin_save_event($1)`, [JSON.stringify({ id: 'soon', name: 'Soon', price: 0, opens_at: new Date(Date.now() + 5 * 60e3).toISOString(), hold_minutes: 15, promote_minutes: 60, is_new: true })])
  await as(n1, 'select follow($1, true)', ['soon']); await as(n3, 'select follow($1, true)', ['soon'])
  await as(admin, 'select admin_save_slot($1, $2, $3, $4, $5)', ['news', only, 'S0', 1, new Date(Date.now() + 20 * 60e3).toISOString()])
  await pool.query('select reminders()'); await pool.query('select reminders()')
  const due = await next(); assert.deepEqual(due.map((n) => n.to[0].endpoint + n.title.split(' at ')[0]).sort(), [at('n1') + 'MART Mela: Soon booking', at('n2') + 'MART Mela: news'].sort(), 'n3 never turned notifications on')
  assert.ok((await as(n1, 'select my_state()')).follows.includes('soon'))
  await as(n3, 'select push_on($1, $2, $3)', [at('n1'), K, A]); await pool.query('select push_done($1, $2, $3)', [secret, due.map((n) => n.id), [at('n2')]])
  assert.deepEqual((await pool.query("select count(*)::int c from push_subs where user_id = any ($1)", [[n1.sub, n2.sub]])).rows[0].c, 0, 'a shared phone follows its last account; a dead one is dropped')
  await refuse(as(n1, 'select * from push_config'), /permission denied/)
  // desk team: crew run the day, leads run the money and the list
  const crew = person('C1', 'crew@mdi.ac.in'); await enrol([crew])
  await refuse(as(crew, 'select admin_state()'), /not_admin/)
  await refuse(as(r1, 'select admin_team($1, $2)', ['s1@mdi.ac.in', 'lead']), /not_lead/)
  await as(admin, 'select admin_team($1, $2)', [' Crew@mdi.ac.in', 'crew'])
  const seen = await as(crew, 'select my_state()'); assert.equal(seen.admin, true); assert.equal(seen.lead, false)
  assert.deepEqual((await as(crew, 'select admin_state()')).team, [])
  assert.equal((await as(admin, 'select admin_state()')).team.length, 2)
  for (const [q, a] of [
    ['admin_team($1, $2)', ['crew@mdi.ac.in', 'lead']], ['admin_save_payment($1, $2)', ['me@upi', 'Me']], ['admin_payment()', []],
    ['admin_save_event($1)', [{ id: 'fee', name: 'Fee', price: 0 }]], ['admin_save_slot($1, $2, $3, $4)', ['fee', fee, 'S', 900]],
    ['admin_remove_slot($1)', [fee]], ['admin_remove_event($1)', ['fee']], ['admin_tester($1, $2)', ['x@y.com', true]],
  ]) await refuse(as(crew, `select ${q}`, a), /not_lead/)
  await as(r2, 'select submit_payment($1, $2, $3)', [f.id, '999999999999', `${r2.sub}/p.jpg`])
  await as(crew, 'select admin_decide($1, $2)', [f.id, 'confirmed'])
  assert.equal((await as(crew, 'select admin_check_in($1)', [f.code])).ok, true)
  assert.deepEqual((await db.query('select decided_by, checked_in_by from bookings where id = $1', [f.id])).rows[0], { decided_by: 'crew@mdi.ac.in', checked_in_by: 'crew@mdi.ac.in' })
  await refuse(as(admin, 'select admin_team($1, null)', ['mart@mdi.ac.in']), /not_yourself/)
  await refuse(as(admin, 'select admin_team($1, $2)', ['nonsense', 'crew']), /bad_email/)
  // the day itself: numbers, doors, jobs
  const t = await as(crew, 'select desk_today()'), feeNow = t.events.find((e) => e.id === 'fee').slots[0]
  assert.deepEqual([feeNow.taken, feeNow.confirmed, feeNow.here], [1, 1, 1]); assert.equal(typeof t.received, 'number')
  await as(crew, 'select desk_undo_check_in($1)', [f.id])
  const wrong = await as(crew, 'select desk_check_in($1, $2)', [f.code, 'hand']); assert.equal(wrong.elsewhere, true); assert.equal(wrong.ok, false)
  assert.equal((await as(crew, 'select desk_check_in($1, $2)', [f.code, 'fee'])).ok, true, 'the wrong door did not use the pass up')
  assert.equal((await as(crew, 'select desk_check_in($1, null)', [f.code])).ok, false)
  for (const q of ['desk_today()', `desk_check_in('${f.code}', null)`, `desk_undo_check_in('${f.id}')`, `jobs_add('[]')`, 'job_done(1, true)', 'job_remove(1)'])
    await refuse(as(r1, `select ${q}`), /not_admin/)
  await refuse(as(r1, 'select * from jobs'), /permission denied/)
  await as(admin, 'select jobs_add($1)', [JSON.stringify([{ title: 'Test the vests', place: 'Laser Tag', urgent: true }])])
  await as(crew, 'select jobs_add($1)', [JSON.stringify([{ title: 'Bring water' }])])
  const [j1, j2] = (await as(crew, 'select desk_today()')).jobs; assert.equal(j1.urgent, true)
  await as(crew, 'select job_done($1, true)', [j1.id]); await refuse(as(crew, 'select job_remove($1)', [j1.id]), /not_lead/)
  await as(crew, 'select job_remove($1)', [j2.id]); assert.equal((await as(admin, 'select desk_today()')).jobs[0].done_by, 'crew@mdi.ac.in')
  await as(admin, 'select admin_team($1, null)', ['crew@mdi.ac.in'])
  await refuse(as(crew, 'select admin_state()'), /not_admin/)
  console.log('rules: all checks passed')
}

async function rush(name, { students, connections, caps, price, cancels }) {
  const slots = await event(name, price, caps)
  const list = Array.from({ length: students }, (_, i) => person(`${name}${i}`))
  await enrol(list)
  await pool.end(); pool = new pg.Pool({ ...conn, max: connections })
  await Promise.all(Array.from({ length: connections }, () => pool.query('select pg_sleep(0.05)')))
  let peak = 0, watching = true
  const watch = (async () => { while (watching) { for (const [i, s] of slots.entries()) { const n = await taken(s); peak = Math.max(peak, n - caps[i]) } } })()
  const ms = [], errors = []
  const t0 = performance.now()
  await Promise.all(list.map(async (p, i) => {
    const slot = slots[i % slots.length]
    const tap = async (s) => { const t = performance.now(); try { return await claim(p, s) } catch (e) { errors.push(e.message) } finally { ms.push(performance.now() - t) } }
    // a third double-tap, and some tap two different slots of the event at the same moment
    const got = (await Promise.all([tap(slot), ...(i % 3 === 0 ? [tap(slot)] : []), ...(i % 7 === 0 ? [tap(slots[(i + 1) % slots.length])] : [])]))[0]
    if (got && i % 10 < cancels && got.status !== 'waitlist') await as(p, 'select cancel_booking($1)', [got.id])
  }))
  const total = performance.now() - t0
  await db.query('select sweep()')
  watching = false; await watch
  const twice = (await db.query(`select count(*)::int n from (select roll_no from bookings where event_id = $1 and status in ('held','review','confirmed','waitlist') group by 1 having count(*) > 1) x`, [name])).rows[0].n
  assert.deepEqual(errors, []); assert.ok(peak <= 0, `overbooked by ${peak}`); assert.equal(twice, 0)
  for (const [i, s] of slots.entries()) {
    assert.equal(await taken(s), caps[i], 'every seat is filled, none extra')
    // nobody on the waitlist was there before someone who got a seat (cancellations aside)
    const jumped = (await db.query(`select count(*)::int n from bookings w where w.slot_id = $1 and w.status = 'waitlist' and w.seq < (select max(seq) from bookings where slot_id = $1 and status in ('held','confirmed'))`, [s])).rows[0].n
    assert.equal(jumped, 0, 'waitlist order kept')
  }
  console.log(`${name}: ${students} students, ${ms.length} taps, ${connections} connections, ${caps.join('+')} seats -> ${(total / 1000).toFixed(1)}s total, typical ${pct(ms, 0.5)}ms, slowest ${pct(ms, 1)}ms, 0 overbooked, 0 double, 0 errors`)
}

// Each part gets its own Postgres, so they run side by side: `run.mjs` starts them all, `run.mjs <part>` runs one.
const PARTS = {
  rules,
  free: () => rush('laser-free', { students: 1000, connections: 10, caps: [40, 40, 40], price: 0, cancels: 1 }),
  paid: () => rush('laser-paid', { students: 1000, connections: 10, caps: [40, 40, 40], price: 200, cancels: 2 }),
  single: () => rush('one-slot', { students: 1000, connections: 60, caps: [50], price: 0, cancels: 3 }),
}
const part = process.argv[2]
if (!part) {
  const codes = await Promise.all(Object.keys(PARTS).map((k) => new Promise((ok) => spawn(process.execPath, [import.meta.filename, k], { stdio: 'inherit' }).on('exit', (c) => ok(c ?? 1)))))
  process.exit(codes.some(Boolean) ? 1 : 0)
}
// any free port: a Postgres left over from a killed run must not fail the next one
const freePort = () => new Promise((ok) => { const n = createServer().listen(0, () => { const { port } = n.address(); n.close(() => ok(port)) }) })
let failed = false, conn, stop
try {
  ({ db, conn, stop } = await startPg(await freePort()))
  pool = new pg.Pool({ ...conn, max: 5 })
  if (part !== 'rules') await db.query('update settings set open_to_all = true')
  await PARTS[part]()
} catch (e) { failed = true; console.error(e) } finally {
  await pool?.end().catch(() => {}); await stop?.()
}
process.exit(failed ? 1 : 0)
