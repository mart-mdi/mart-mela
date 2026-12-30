-- MART Mela registration: seats are claimed inside the database, one slot at a time.
--
-- The rule that prevents overbooking: every change to a slot's seats first locks that slot's row,
-- then counts the live bookings, then writes. Two people can never count at the same moment.
-- Students have no rights on any table; they can only call the functions granted at the end.

create table public.settings (
  id boolean primary key default true check (id),
  open_to_all boolean not null default false,        -- false = demo: only `testers` get in
  upi_id text, upi_name text
);
insert into public.settings default values;

create table public.testers (email text primary key check (email = lower(btrim(email))));
create table public.admins (email text primary key check (email = lower(btrim(email))));

create table public.events (
  id text primary key,
  name text not null,
  price integer not null default 0 check (price >= 0),   -- rupees; 0 = free
  opens_at timestamptz,                                    -- null = locked
  closes_at timestamptz,
  hold_minutes integer not null default 15 check (hold_minutes between 1 and 1440),       -- time to pay after claiming
  promote_minutes integer not null default 720 check (promote_minutes between 1 and 10080), -- same, for someone moved up from the waitlist
  sort integer not null default 0
);

create table public.slots (
  id bigint generated always as identity primary key,
  event_id text not null references public.events on update cascade,
  label text not null,
  capacity integer not null check (capacity >= 0),
  sort integer not null default 0,
  unique (event_id, label),
  unique (id, event_id)
);

create table public.profiles (
  user_id uuid primary key references auth.users on delete cascade,
  email text not null,
  name text not null check (length(name) between 2 and 80),
  roll_no text not null unique check (length(roll_no) between 2 and 20),
  phone text not null check (phone ~ '^[6-9][0-9]{9}$')
);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  seq bigint generated always as identity,                 -- waitlist order
  event_id text not null,
  slot_id bigint not null,
  user_id uuid references auth.users on delete set null,   -- null when MART added them by hand
  name text not null, roll_no text not null, phone text, email text,
  status text not null check (status in ('held', 'review', 'confirmed', 'waitlist', 'cancelled', 'expired', 'rejected')),
  hold_until timestamptz,
  amount integer not null default 0,
  utr text, screenshot text,
  code text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  added_by text, checked_in_at timestamptz, checked_in_by text,
  created_at timestamptz not null default now(),
  foreign key (slot_id, event_id) references public.slots (id, event_id) on update cascade,
  check (status <> 'held' or hold_until is not null)
);
-- one live booking per person per event, whoever made it
create unique index bookings_one_per_event on public.bookings (event_id, roll_no)
  where status in ('held', 'review', 'confirmed', 'waitlist');
create index bookings_slot on public.bookings (slot_id, status, seq);
create index bookings_user on public.bookings (user_id);
-- a payment reference pays for one booking only
create unique index bookings_utr on public.bookings (utr) where utr is not null and status <> 'rejected';

alter table public.settings enable row level security;
alter table public.testers enable row level security;
alter table public.admins enable row level security;
alter table public.events enable row level security;
alter table public.slots enable row level security;
alter table public.profiles enable row level security;
alter table public.bookings enable row level security;
revoke all on all tables in schema public from anon, authenticated;

-- ---------------------------------------------------------------- who is calling

create function public._email() returns text
language sql stable set search_path = '' as $$
  -- Google accounts only: an email typed into a password sign-up proves nothing
  select case when auth.jwt() -> 'app_metadata' ->> 'provider' = 'google'
    then lower(btrim(auth.jwt() ->> 'email')) end
$$;

create function public._is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where email = public._email())
$$;

create function public._allowed() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(public._is_admin()
    or exists (select 1 from public.testers where email = public._email())
    or ((select open_to_all from public.settings) and public._email() like '%@mdi.ac.in'), false)
$$;

create function public._need_student() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public._allowed() then raise exception 'not_allowed' using errcode = '42501'; end if;
end $$;

create function public._need_admin() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public._is_admin() then raise exception 'not_admin' using errcode = '42501'; end if;
end $$;

-- ---------------------------------------------------------------- seats

-- Caller must hold the slot's row lock. Drops unpaid holds that ran out, then moves the waitlist up.
create function public._settle(p_slot bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare v_free integer; v_ev public.events;
begin
  update public.bookings set status = 'expired'
    where slot_id = p_slot and status = 'held' and hold_until < now();
  select s.capacity - (select count(*) from public.bookings b where b.slot_id = p_slot and b.status in ('held', 'review', 'confirmed'))
    into v_free from public.slots s where s.id = p_slot;
  if v_free <= 0 then return; end if;
  select e.* into v_ev from public.events e join public.slots s on s.event_id = e.id where s.id = p_slot;
  update public.bookings b set
      status = case when b.amount = 0 then 'confirmed' else 'held' end,
      hold_until = case when b.amount = 0 then null else now() + make_interval(mins => v_ev.promote_minutes) end
    where b.id in (select w.id from public.bookings w where w.slot_id = p_slot and w.status = 'waitlist' order by w.seq limit v_free);
end $$;

create function public._booking_json(b public.bookings) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', b.id, 'event', b.event_id, 'slot', b.slot_id, 'status', b.status,
    'hold_until', b.hold_until, 'amount', b.amount, 'code', b.code, 'checked_in', b.checked_in_at is not null,
    'ahead', case when b.status = 'waitlist' then
      (select count(*) from public.bookings w where w.slot_id = b.slot_id and w.status = 'waitlist' and w.seq < b.seq) end)
$$;

-- The one everybody hits at once. Safe to call twice: a second tap returns the first booking.
create function public.claim(p_slot bigint) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_p public.profiles; v_ev public.events; v_cap integer; v_used integer; v_b public.bookings; v_event text;
begin
  perform public._need_student();
  select * into v_p from public.profiles where user_id = auth.uid();
  if v_p.user_id is null then raise exception 'no_profile' using errcode = '22023'; end if;

  select e.* into v_ev from public.events e join public.slots s on s.event_id = e.id where s.id = p_slot;
  if v_ev.id is null then raise exception 'no_slot' using errcode = '22023'; end if;
  if v_ev.opens_at is null or now() < v_ev.opens_at then raise exception 'not_open' using errcode = '22023'; end if;
  if v_ev.closes_at is not null and now() >= v_ev.closes_at then raise exception 'closed' using errcode = '22023'; end if;

  -- already in? answer without queueing for the lock
  select * into v_b from public.bookings where event_id = v_ev.id and roll_no = v_p.roll_no
    and (status in ('review', 'confirmed', 'waitlist') or (status = 'held' and hold_until >= now()));
  if v_b.id is not null then return public._booking_json(v_b); end if;

  select capacity, event_id into v_cap, v_event from public.slots where id = p_slot for update;
  perform public._settle(p_slot);
  select count(*) into v_used from public.bookings where slot_id = p_slot and status in ('held', 'review', 'confirmed');

  -- my own unpaid hold in another slot ran out: let go of it, or it would block this one
  update public.bookings set status = 'expired'
    where event_id = v_event and roll_no = v_p.roll_no and status = 'held' and hold_until < now();

  insert into public.bookings (event_id, slot_id, user_id, name, roll_no, phone, email, amount, status, hold_until)
  values (v_event, p_slot, v_p.user_id, v_p.name, v_p.roll_no, v_p.phone, v_p.email, v_ev.price,
    case when v_used >= v_cap then 'waitlist' when v_ev.price = 0 then 'confirmed' else 'held' end,
    case when v_used < v_cap and v_ev.price > 0 then now() + make_interval(mins => v_ev.hold_minutes) end)
  on conflict (event_id, roll_no) where status in ('held', 'review', 'confirmed', 'waitlist') do nothing
  returning * into v_b;
  if v_b.id is null then  -- the same person's other tap won
    select * into v_b from public.bookings where event_id = v_ev.id and roll_no = v_p.roll_no
      and status in ('held', 'review', 'confirmed', 'waitlist');
  end if;
  return public._booking_json(v_b);
end $$;

-- ---------------------------------------------------------------- student calls

create function public.save_profile(p_name text, p_roll text, p_phone text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_roll text := upper(regexp_replace(coalesce(p_roll, ''), '\s', '', 'g'));
begin
  perform public._need_student();
  if exists (select 1 from public.profiles where roll_no = v_roll and user_id <> auth.uid()) then
    raise exception 'roll_taken' using errcode = '22023'; end if;
  -- the roll number is what "one booking each" hangs on, so it is fixed once there is a booking
  if exists (select 1 from public.profiles where user_id = auth.uid() and roll_no <> v_roll)
     and exists (select 1 from public.bookings where user_id = auth.uid()) then
    raise exception 'roll_locked' using errcode = '22023'; end if;
  insert into public.profiles (user_id, email, name, roll_no, phone)
  values (auth.uid(), public._email(), btrim(p_name), v_roll, p_phone)
  on conflict (user_id) do update set name = excluded.name, roll_no = excluded.roll_no, phone = excluded.phone, email = excluded.email;
end $$;

create function public.my_state() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public._allowed() then return jsonb_build_object('allowed', false); end if;
  return jsonb_build_object(
    'allowed', true, 'admin', public._is_admin(), 'now', now(), 'demo', (select not open_to_all from public.settings),
    'upi', (select jsonb_build_object('id', upi_id, 'name', upi_name) from public.settings),
    'profile', (select jsonb_build_object('name', name, 'roll', roll_no, 'phone', phone) from public.profiles where user_id = auth.uid()),
    'events', (select coalesce(jsonb_agg(jsonb_build_object('id', e.id, 'name', e.name, 'price', e.price, 'opens_at', e.opens_at, 'closes_at', e.closes_at,
        'slots', (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'label', s.label, 'left',
            greatest(0, s.capacity - (select count(*) from public.bookings b where b.slot_id = s.id
              and (b.status in ('review', 'confirmed') or (b.status = 'held' and b.hold_until >= now()))))) order by s.sort, s.id), '[]')
          from public.slots s where s.event_id = e.id)) order by e.sort, e.name), '[]') from public.events e),
    'bookings', (select coalesce(jsonb_agg(public._booking_json(b) order by b.seq desc), '[]') from public.bookings b
      where b.user_id = auth.uid() and b.status in ('held', 'review', 'confirmed', 'waitlist', 'rejected', 'expired')));
end $$;

create function public.submit_payment(p_booking uuid, p_utr text, p_screenshot text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_slot bigint; v_b public.bookings;
begin
  perform public._need_student();
  if p_utr !~ '^[0-9]{12}$' then raise exception 'bad_utr' using errcode = '22023'; end if;
  if p_screenshot is null or split_part(p_screenshot, '/', 1) <> auth.uid()::text
     or not exists (select 1 from storage.objects o where o.bucket_id = 'payments' and o.name = p_screenshot) then
    raise exception 'no_screenshot' using errcode = '22023'; end if;
  if exists (select 1 from public.bookings where utr = p_utr and status <> 'rejected' and id <> p_booking) then
    raise exception 'utr_used' using errcode = '22023'; end if;
  select slot_id into v_slot from public.bookings where id = p_booking and user_id = auth.uid();
  perform 1 from public.slots where id = v_slot for update;
  update public.bookings set status = 'review', utr = p_utr, screenshot = p_screenshot, hold_until = null
    where id = p_booking and user_id = auth.uid() and status = 'held' and hold_until >= now() returning * into v_b;
  if v_b.id is null then raise exception 'hold_over' using errcode = '22023'; end if;
  return public._booking_json(v_b);
end $$;

-- Free places and waitlist places can be given up by the student; paid ones go through MART.
create function public.cancel_booking(p_booking uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_slot bigint;
begin
  perform public._need_student();
  select slot_id into v_slot from public.bookings where id = p_booking and user_id = auth.uid();
  if v_slot is null then raise exception 'no_booking' using errcode = '22023'; end if;
  perform 1 from public.slots where id = v_slot for update;
  update public.bookings set status = 'cancelled' where id = p_booking and checked_in_at is null
    and (status in ('waitlist', 'held') or (status = 'confirmed' and amount = 0));
  if not found then raise exception 'ask_mart' using errcode = '22023'; end if;
  perform public._settle(v_slot);
end $$;

-- ---------------------------------------------------------------- MART calls

create function public.admin_state() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public._need_admin();
  return jsonb_build_object(
    'open_to_all', (select open_to_all from public.settings),
    'testers', (select coalesce(jsonb_agg(email order by email), '[]') from public.testers),
    'events', (select coalesce(jsonb_agg(to_jsonb(e) || jsonb_build_object('slots',
        (select coalesce(jsonb_agg(to_jsonb(s) order by s.sort, s.id), '[]') from public.slots s where s.event_id = e.id)) order by e.sort, e.name), '[]') from public.events e),
    'bookings', (select coalesce(jsonb_agg(to_jsonb(b) order by b.seq), '[]') from public.bookings b));
end $$;

create function public.admin_save_event(p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public._need_admin();
  insert into public.events (id, name, price, opens_at, closes_at, hold_minutes)
  values (p ->> 'id', p ->> 'name', (p ->> 'price')::integer, (p ->> 'opens_at')::timestamptz, (p ->> 'closes_at')::timestamptz, coalesce((p ->> 'hold_minutes')::integer, 15))
  on conflict (id) do update set name = excluded.name, price = excluded.price, opens_at = excluded.opens_at,
    closes_at = excluded.closes_at, hold_minutes = excluded.hold_minutes;
end $$;

create function public.admin_save_slot(p_event text, p_id bigint, p_label text, p_capacity integer) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public._need_admin();
  if p_id is null then
    insert into public.slots (event_id, label, capacity) values (p_event, btrim(p_label), p_capacity);
  else
    perform 1 from public.slots where id = p_id for update;
    -- lowering below the seats already taken keeps those people; it just stops new ones
    update public.slots set label = btrim(p_label), capacity = p_capacity where id = p_id and event_id = p_event;
    perform public._settle(p_id);
  end if;
end $$;

-- By hand: alumni, dead phones, last-minute guests. Respects the capacity like everyone else.
create function public.admin_add(p_slot bigint, p_name text, p_roll text, p_phone text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_s public.slots; v_used integer; v_b public.bookings;
begin
  perform public._need_admin();
  select * into v_s from public.slots where id = p_slot for update;
  if v_s.id is null then raise exception 'no_slot' using errcode = '22023'; end if;
  perform public._settle(p_slot);
  select count(*) into v_used from public.bookings where slot_id = p_slot and status in ('held', 'review', 'confirmed');
  if v_used >= v_s.capacity then raise exception 'full' using errcode = '22023'; end if;
  insert into public.bookings (event_id, slot_id, name, roll_no, phone, status, added_by)
  values (v_s.event_id, p_slot, btrim(p_name), upper(regexp_replace(p_roll, '\s', '', 'g')), nullif(p_phone, ''), 'confirmed', public._email())
  on conflict do nothing returning * into v_b;
  if v_b.id is null then raise exception 'already_booked' using errcode = '22023'; end if;
  return public._booking_json(v_b);
end $$;

create function public.admin_decide(p_booking uuid, p_status text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_slot bigint;
begin
  perform public._need_admin();
  if p_status not in ('confirmed', 'rejected', 'cancelled') then raise exception 'bad_status' using errcode = '22023'; end if;
  select slot_id into v_slot from public.bookings where id = p_booking;
  perform 1 from public.slots where id = v_slot for update;
  update public.bookings set status = p_status, hold_until = null where id = p_booking
    and (status = 'review' or (p_status = 'cancelled' and status in ('held', 'confirmed', 'waitlist')));
  if not found then raise exception 'cannot_change' using errcode = '22023'; end if;
  perform public._settle(v_slot);
end $$;

create function public.admin_check_in(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_b public.bookings; v_first boolean;
begin
  perform public._need_admin();
  update public.bookings set checked_in_at = now(), checked_in_by = public._email()
    where code = upper(btrim(p_code)) and status = 'confirmed' and checked_in_at is null returning * into v_b;
  v_first := v_b.id is not null;
  if not v_first then select * into v_b from public.bookings where code = upper(btrim(p_code)); end if;
  if v_b.id is null then raise exception 'no_booking' using errcode = '22023'; end if;
  return jsonb_build_object('ok', v_first, 'status', v_b.status, 'name', v_b.name, 'roll', v_b.roll_no, 'checked_in_at', v_b.checked_in_at,
    'event', (select name from public.events where id = v_b.event_id), 'slot', (select label from public.slots where id = v_b.slot_id));
end $$;

create function public.admin_tester(p_email text, p_add boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public._need_admin();
  if p_add then insert into public.testers values (lower(btrim(p_email))) on conflict do nothing;
  else delete from public.testers where email = lower(btrim(p_email)); end if;
end $$;

-- every minute: free unpaid seats and move waitlists up, even when nobody is booking
create function public.sweep() returns void
language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  for r in select distinct slot_id from public.bookings
    where (status = 'held' and hold_until < now()) or status = 'waitlist' order by slot_id loop
    perform 1 from public.slots where id = r.slot_id for update;
    perform public._settle(r.slot_id);
  end loop;
end $$;

-- ---------------------------------------------------------------- who may call what

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.claim(bigint), public.save_profile(text, text, text), public.my_state(),
  public.submit_payment(uuid, text, text), public.cancel_booking(uuid),
  public.admin_state(), public.admin_save_event(jsonb), public.admin_save_slot(text, bigint, text, integer),
  public.admin_add(bigint, text, text, text), public.admin_decide(uuid, text), public.admin_check_in(text),
  public.admin_tester(text, boolean) to authenticated;
-- the storage policies below run as the caller
grant execute on function public._email(), public._is_admin(), public._allowed() to authenticated;

-- ---------------------------------------------------------------- payment screenshots (private)

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('payments', 'payments', false, 524288, array['image/jpeg']) on conflict (id) do nothing;
create policy "payments: upload to own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'payments' and (select public._allowed()) and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "payments: own, or MART" on storage.objects for select to authenticated
  using (bucket_id = 'payments' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public._is_admin())));
