// A throwaway real Postgres with just enough of Supabase (roles, auth, storage) to run the migrations.
import EmbeddedPostgres from 'embedded-postgres'
import pg from 'pg'
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const STUB = `
  create role anon nologin; create role authenticated nologin;
  grant usage on schema public to anon, authenticated;
  create schema auth; grant usage on schema auth to anon, authenticated;
  create table auth.users (id uuid primary key);
  create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
  create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt() ->> 'sub', '')::uuid $$;
  create schema storage; grant usage on schema storage to authenticated;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
  grant select, insert on storage.objects to authenticated; alter table storage.objects enable row level security;
  create function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;`

export async function startPg(port) {
  const dir = mkdtempSync(join(tmpdir(), 'mela-pg-'))
  const server = new EmbeddedPostgres({ databaseDir: join(dir, 'db'), user: 'postgres', password: 'local-test-only', port, persistent: false,
    initdbFlags: ['--encoding=UTF8', '--locale=C'], onLog() {}, onError() {} })
  const conn = { host: 'localhost', port, user: 'postgres', password: 'local-test-only', database: 'postgres' }
  await server.initialise(); await server.start()
  const db = new pg.Client(conn); await db.connect()
  await db.query(STUB)
  const mig = join(import.meta.dirname, '..', 'migrations')
  for (const f of readdirSync(mig).sort()) await db.query(readFileSync(join(mig, f), 'utf8'))
  const stop = async () => {
    await db.end().catch(() => {}); await server.stop().catch(() => {})
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  }
  return { db, conn, stop }
}

/** One API call, the way Supabase makes it: its own transaction, as the signed-in user. */
export async function as(pool, who, sql, args = []) {
  const c = await pool.connect()
  try {
    await c.query('begin')
    await c.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify(who ?? {})])
    await c.query(`set local role ${who ? 'authenticated' : 'anon'}`)
    const r = await c.query(sql, args)
    await c.query('commit')
    return r.rows[0] ? Object.values(r.rows[0])[0] : undefined
  } catch (e) { await c.query('rollback'); throw e } finally { c.release() }
}
