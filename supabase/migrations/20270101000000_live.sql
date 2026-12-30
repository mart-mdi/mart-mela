-- The live strip and phone notifications: when each slot starts, which events a student wants
-- to hear about, which phones asked for notifications, and a queue of notices to send them.

alter table public.slots add column starts_at timestamptz; -- shown only to signed-in students

create table public.follows (
  user_id uuid not null references auth.users on delete cascade,
  event_id text not null references public.events on update cascade on delete cascade,
  primary key (user_id, event_id)
);

-- one row per phone. Only the real push services: the sender posts to whatever address is in here.
create table public.push_subs (
  endpoint text primary key check (length(endpoint) < 1000 and
    endpoint ~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.push\.apple\.com|[a-z0-9.-]+\.notify\.windows\.com)/'),
  user_id uuid not null references auth.users on delete cascade,
  p256dh text not null check (p256dh ~ '^[A-Za-z0-9_-]{87}$'),
  auth text not null check (auth ~ '^[A-Za-z0-9_-]{22}$'),
  created_at timestamptz not null default now()
);
create index on public.push_subs (user_id);

create table public.notices (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  key text not null,                  -- what it is about; the same news is never sent twice
  title text not null, body text not null,
  good_until timestamptz not null,    -- late news is dropped, not sent
  claimed_at timestamptz, tries integer not null default 0, done_at timestamptz,
  unique (user_id, key)
);
create index on public.notices (id) where done_at is null;

-- The sender makes its own signing key on its first run and keeps it here. `secret` is how it proves who it is.
create table public.push_config (
  id boolean primary key default true check (id),
  secret text not null default gen_random_uuid()::text || gen_random_uuid()::text,
  public_key text, private_jwk jsonb
);
insert into public.push_config default values;

alter table public.follows enable row level security;
alter table public.push_subs enable row level security;
alter table public.notices enable row level security;
alter table public.push_config enable row level security;
revoke all on public.follows, public.push_subs, public.notices, public.push_config from anon, authenticated;

create function public._clock(p timestamptz) returns text
language sql stable set search_path = '' as $$ select to_char(p at time zone 'Asia/Kolkata', 'FMHH12:MI am') $$;

create function public._notify(p_user uuid, p_key text, p_title text, p_body text, p_until timestamptz) returns void
language sql security definer set search_path = '' as $$
  insert into public.notices (user_id, key, title, body, good_until)
    select p_user, p_key, p_title, p_body, p_until where exists (select 1 from public.push_subs where user_id = p_user)
    on conflict do nothing
$$;

-- News about a booking that the student did not make happen themselves.
create function public._booking_news() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := new.user_id; v_what text; v_title text; v_body text;
begin
  if v_user is null and new.added_by is not null then select user_id into v_user from public.profiles where email = new.email; end if;
  if v_user is null then return null; end if;
  select e.name || ', ' || s.label || coalesce(', ' || public._clock(s.starts_at), '') into v_what
    from public.slots s join public.events e on e.id = s.event_id where s.id = new.slot_id;
  if old.status = 'waitlist' and new.status = 'held' then
    v_title := 'A seat opened up for you'; v_body := v_what || '. Pay ₹' || new.amount || ' by ' || public._clock(new.hold_until) || ' to keep it.';
  elsif old.status = 'waitlist' and new.status = 'confirmed' then
    v_title := 'You got a seat'; v_body := v_what || '. Your pass is ready.';
  elsif old.status = 'review' and new.status = 'confirmed' then
    v_title := 'Payment approved'; v_body := v_what || '. Your pass is ready.';
  elsif old.status = 'review' and new.status = 'rejected' then
    v_title := 'Payment not matched'; v_body := v_what || '. Your seat was released. If you did pay, show MART your payment.';
  elsif new.status = 'cancelled' and new.decided_by is not null then
    v_title := 'MART cancelled your booking'; v_body := v_what || '. Ask at the MART desk if you did not expect that.';
  else return null; end if;
  perform public._notify(v_user, new.id || ':' || new.status, v_title, v_body, coalesce(case when new.status = 'held' then new.hold_until end, now() + interval '6 hours'));
  return null;
end $$;
create trigger booking_news after update of status on public.bookings
  for each row when (old.status is distinct from new.status) execute function public._booking_news();

-- Every minute: events about to open for those who asked, and slots about to start.
create function public.reminders() returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public._notify(f.user_id, 'open:' || e.id || ':' || extract(epoch from e.opens_at)::bigint,
      e.name || ' opens at ' || public._clock(e.opens_at), 'Sign in now so you are ready to pick a slot.', e.opens_at + interval '10 minutes')
    from public.events e join public.follows f on f.event_id = e.id
    where e.opens_at > now() and e.opens_at <= now() + interval '10 minutes'
      and not exists (select 1 from public.bookings b where b.event_id = e.id and b.user_id = f.user_id and b.status in ('held', 'review', 'confirmed', 'waitlist'));
  perform public._notify(coalesce(b.user_id, p.user_id), 'start:' || b.id || ':' || extract(epoch from s.starts_at)::bigint,
      e.name || ' starts at ' || public._clock(s.starts_at), s.label || '. Have your pass ready.', s.starts_at + interval '5 minutes')
    from public.slots s join public.events e on e.id = s.event_id join public.bookings b on b.slot_id = s.id
      left join public.profiles p on b.user_id is null and b.added_by is not null and p.email = b.email
    where s.starts_at > now() and s.starts_at <= now() + interval '30 minutes' and b.status = 'confirmed' and b.checked_in_at is null
      and coalesce(b.user_id, p.user_id) is not null;
end $$;

-- What a student can do.
create function public.follow(p_event text, p_on boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public._allowed() then raise exception 'not_allowed'; end if;
  if p_on then insert into public.follows select auth.uid(), id from public.events where id = p_event on conflict do nothing;
  else delete from public.follows where user_id = auth.uid() and event_id = p_event; end if;
end $$;

create function public.push_on(p_endpoint text, p_p256dh text, p_auth text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public._allowed() then raise exception 'not_allowed'; end if;
  -- a phone belongs to whoever signed in on it last
  insert into public.push_subs (endpoint, user_id, p256dh, auth) values (p_endpoint, auth.uid(), p_p256dh, p_auth)
    on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, created_at = now();
  delete from public.push_subs where endpoint in (select endpoint from public.push_subs where user_id = auth.uid() order by created_at desc offset 5);
exception when check_violation then raise exception 'push_unknown';
end $$;

create function public.push_off(p_endpoint text) returns void
language sql security definer set search_path = '' as $$ delete from public.push_subs where endpoint = p_endpoint and user_id = auth.uid() $$;

create function public.push_test() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public._allowed() then raise exception 'not_allowed'; end if;
  perform public._notify(auth.uid(), 'test:' || to_char(now(), 'YYYYMMDDHH24MI'), 'Notifications work', 'This is how news about your bookings will arrive.', now() + interval '10 minutes'); -- one a minute at most
end $$;

-- What the sender can do. Callable from outside, so each one checks the secret first.
create function public._need_sender(p_secret text) returns void
language plpgsql stable security definer set search_path = '' as $$
begin if not exists (select 1 from public.push_config where secret = p_secret) then raise exception 'not_sender'; end if; end $$;

create function public.push_keys(p_secret text, p_public text default null, p_private jsonb default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform public._need_sender(p_secret);
  if p_public is not null then update public.push_config set public_key = p_public, private_jwk = p_private where public_key is null; end if; -- the first key stays
  return (select jsonb_build_object('public', public_key, 'private', private_jwk) from public.push_config);
end $$;

-- Hands out a batch. Two senders never get the same notice; one that died gives it back after 3 minutes.
create function public.push_next(p_secret text, p_limit integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v jsonb;
begin
  perform public._need_sender(p_secret);
  with mine as (
      select id from public.notices where done_at is null and good_until > now() and tries < 3 and (claimed_at is null or claimed_at < now() - interval '3 minutes')
        order by id limit least(p_limit, 500) for update skip locked),
    got as (update public.notices n set claimed_at = now(), tries = tries + 1 from mine where n.id = mine.id returning n.*)
    select coalesce(jsonb_agg(jsonb_build_object('id', g.id, 'title', g.title, 'body', g.body, 'tag', split_part(g.key, ':', 1) || ':' || split_part(g.key, ':', 2),
      'ttl', greatest(60, extract(epoch from g.good_until - now())::int),
      'to', (select coalesce(jsonb_agg(jsonb_build_object('endpoint', p.endpoint, 'p256dh', p.p256dh, 'auth', p.auth)), '[]') from public.push_subs p where p.user_id = g.user_id))), '[]') into v from got g;
  return v;
end $$;

create function public.push_done(p_secret text, p_ids bigint[], p_gone text[]) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public._need_sender(p_secret);
  update public.notices set done_at = now() where id = any (p_ids);
  delete from public.push_subs where endpoint = any (p_gone); -- notifications turned off, or the app was removed
end $$;

create or replace function public.my_state() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public._allowed() then return jsonb_build_object('allowed', false); end if;
  return jsonb_build_object(
    'allowed', true, 'admin', public._is_admin(), 'lead', public._is_lead(), 'now', now(), 'demo', (select not open_to_all from public.settings),
    'upi', (select jsonb_build_object('id', upi_id, 'name', upi_name) from public.settings),
    'profile', (select jsonb_build_object('name', name, 'roll', roll_no, 'phone', phone) from public.profiles where user_id = auth.uid()),
    'follows', (select coalesce(jsonb_agg(event_id), '[]') from public.follows where user_id = auth.uid()),
    'push_key', (select public_key from public.push_config),
    'events', (select coalesce(jsonb_agg(jsonb_build_object('id', e.id, 'name', e.name, 'price', e.price, 'opens_at', e.opens_at, 'closes_at', e.closes_at,
        'slots', (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'label', s.label, 'starts', s.starts_at, 'left',
            greatest(0, s.capacity - (select count(*) from public.bookings b where b.slot_id = s.id
              and (b.status in ('review', 'confirmed') or (b.status = 'held' and b.hold_until >= now()))))) order by s.sort, s.id), '[]')
          from public.slots s where s.event_id = e.id)) order by e.sort, e.name), '[]') from public.events e),
    'bookings', (select coalesce(jsonb_agg(public._booking_json(b) order by b.seq desc), '[]') from public.bookings b
      where public._mine(b)
        and (b.status in ('held', 'review', 'confirmed', 'waitlist', 'rejected', 'expired') or (b.status = 'cancelled' and b.decided_by is not null))));
end $$;

create or replace function public.desk_today() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public._need_admin();
  return (
    with n as (
      select slot_id,
        count(*) filter (where status in ('held', 'review', 'confirmed')) as taken,
        count(*) filter (where status = 'waitlist') as waiting,
        count(*) filter (where status = 'review') as to_check,
        count(*) filter (where status = 'confirmed') as confirmed,
        count(*) filter (where status = 'confirmed' and checked_in_at is not null) as here
      from public.bookings group by slot_id)
    select jsonb_build_object(
      'now', now(), 'open_to_all', (select open_to_all from public.settings),
      'people', (select count(distinct roll_no) from public.bookings where status in ('held', 'review', 'confirmed')),
      'received', (select coalesce(sum(amount), 0) from public.bookings where status = 'confirmed'),
      'claimed', (select coalesce(sum(amount), 0) from public.bookings where status = 'review'),
      'events', (select coalesce(jsonb_agg(jsonb_build_object('id', e.id, 'name', e.name, 'price', e.price, 'opens_at', e.opens_at, 'closes_at', e.closes_at,
          'slots', (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'label', s.label, 'starts', s.starts_at, 'capacity', s.capacity,
              'taken', coalesce(n.taken, 0), 'waiting', coalesce(n.waiting, 0), 'to_check', coalesce(n.to_check, 0),
              'confirmed', coalesce(n.confirmed, 0), 'here', coalesce(n.here, 0)) order by s.sort, s.id), '[]')
            from public.slots s left join n on n.slot_id = s.id where s.event_id = e.id)) order by e.sort, e.name), '[]') from public.events e),
      'jobs', (select coalesce(jsonb_agg(to_jsonb(j) order by j.done_at desc nulls first, j.urgent desc, j.id), '[]') from public.jobs j)));
end $$;

drop function public.admin_save_slot(text, bigint, text, integer);
create function public.admin_save_slot(p_event text, p_id bigint, p_label text, p_capacity integer, p_starts timestamptz default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public._need_lead();
  if p_id is null then
    insert into public.slots (event_id, label, capacity, starts_at) values (p_event, btrim(p_label), p_capacity, p_starts);
  else
    perform 1 from public.slots where id = p_id for update;
    -- lowering below the seats already taken keeps those people; it just stops new ones
    update public.slots set label = btrim(p_label), capacity = p_capacity, starts_at = p_starts where id = p_id and event_id = p_event;
    perform public._settle(p_id);
  end if;
end $$;

revoke execute on function public._clock(timestamptz), public._notify(uuid, text, text, text, timestamptz), public._booking_news(), public.reminders(), public._need_sender(text),
  public.follow(text, boolean), public.push_on(text, text, text), public.push_off(text), public.push_test(),
  public.push_keys(text, text, jsonb), public.push_next(text, integer), public.push_done(text, bigint[], text[]),
  public.admin_save_slot(text, bigint, text, integer, timestamptz) from public, anon, authenticated;
grant execute on function public.follow(text, boolean), public.push_on(text, text, text), public.push_off(text), public.push_test(),
  public.admin_save_slot(text, bigint, text, integer, timestamptz) to authenticated;
grant execute on function public.push_keys(text, text, jsonb), public.push_next(text, integer), public.push_done(text, bigint[], text[]) to anon;
