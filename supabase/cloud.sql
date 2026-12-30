-- Supabase only (the local test Postgres has no pg_cron): run once, after the migrations.
create extension if not exists pg_cron;
select cron.schedule('mela-sweep', '* * * * *', 'select public.sweep()');

-- Notifications: run after deploying supabase/functions/push (its default settings are fine; it also checks its own secret).
-- Calls the sender only when something is waiting, and once at the start so it can make its signing key.
create extension if not exists pg_net;
create or replace function public.push_kick() returns void
language plpgsql security definer set search_path = '' as $$
declare v_waiting integer;
begin
  perform public.reminders();
  select count(*) into v_waiting from public.notices where done_at is null and good_until > now() and tries < 3 and (claimed_at is null or claimed_at < now() - interval '3 minutes');
  if v_waiting = 0 and exists (select 1 from public.push_config where public_key is not null) then return; end if;
  perform net.http_post(url := 'https://osdbjtoohhimimisaryk.supabase.co/functions/v1/push', body := '{}'::jsonb, timeout_milliseconds := 60000,
      headers := jsonb_build_object('content-type', 'application/json', 'apikey', 'sb_publishable_XNnJSwuFXNLczWNvu4CiuA_uaPqKwRx', 'x-mela-secret', (select secret from public.push_config)))
    from generate_series(1, least(4, greatest(1, ceil(v_waiting / 250.0)::int)));
end $$;
revoke execute on function public.push_kick() from public, anon, authenticated;
select cron.schedule('mela-push', '* * * * *', 'select public.push_kick()');
