-- Desk access per person. Leads do everything; crew check passes, payments and bookings.
-- Only leads touch the UPI ID, events, testers and this list: whoever sets the UPI ID decides who gets paid.

alter table public.admins add column lead boolean not null default false;
update public.admins set lead = true;                    -- everyone on the desk before this was a lead
alter table public.bookings add column decided_by text;  -- who accepted, refused or cancelled it

create function public._is_lead() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where email = public._email() and lead)
$$;
create function public._need_lead() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public._is_lead() then raise exception 'not_lead' using errcode = '42501'; end if;
end $$;

-- p_role: 'lead', 'crew', or null to remove. Nobody can change themselves, so a lead always remains.
create function public.admin_team(p_email text, p_role text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_email text := lower(btrim(coalesce(p_email, '')));
begin
  perform public._need_lead();
  if v_email !~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$' then raise exception 'bad_email' using errcode = '22023'; end if;
  if v_email = public._email() then raise exception 'not_yourself' using errcode = '22023'; end if;
  if p_role is null then delete from public.admins where email = v_email;
  elsif p_role in ('lead', 'crew') then
    insert into public.admins (email, lead) values (v_email, p_role = 'lead') on conflict (email) do update set lead = excluded.lead;
  else raise exception 'bad_status' using errcode = '22023'; end if;
end $$;

revoke execute on function public._is_lead(), public._need_lead(), public.admin_team(text, text) from public, anon, authenticated;
grant execute on function public.admin_team(text, text) to authenticated;

-- Same functions as before, now with the lead check, the team list, or who decided.
create or replace function public.my_state() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public._allowed() then return jsonb_build_object('allowed', false); end if;
  return jsonb_build_object(
    'allowed', true, 'admin', public._is_admin(), 'lead', public._is_lead(), 'now', now(), 'demo', (select not open_to_all from public.settings),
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

create or replace function public.admin_state() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public._need_admin();
  return jsonb_build_object(
    'team', case when public._is_lead() then (select jsonb_agg(jsonb_build_object('email', email, 'lead', lead) order by lead desc, email) from public.admins) else '[]' end,
    'open_to_all', (select open_to_all from public.settings),
    'testers', (select coalesce(jsonb_agg(email order by email), '[]') from public.testers),
    'events', (select coalesce(jsonb_agg(to_jsonb(e) || jsonb_build_object('slots',
        (select coalesce(jsonb_agg(to_jsonb(s) order by s.sort, s.id), '[]') from public.slots s where s.event_id = e.id)) order by e.sort, e.name), '[]') from public.events e),
    'bookings', (select coalesce(jsonb_agg(to_jsonb(b) order by b.seq), '[]') from public.bookings b));
end $$;

create or replace function public.admin_decide(p_booking uuid, p_status text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_slot bigint;
begin
  perform public._need_admin();
  if p_status not in ('confirmed', 'rejected', 'cancelled') then raise exception 'bad_status' using errcode = '22023'; end if;
  select slot_id into v_slot from public.bookings where id = p_booking;
  perform 1 from public.slots where id = v_slot for update;
  update public.bookings set status = p_status, hold_until = null, decided_by = public._email() where id = p_booking
    and (status = 'review' or (p_status = 'cancelled' and status in ('held', 'confirmed', 'waitlist')));
  if not found then raise exception 'cannot_change' using errcode = '22023'; end if;
  perform public._settle(v_slot);
end $$;

create or replace function public.admin_save_event(p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public._need_lead();
  if (p ->> 'is_new')::boolean and exists (select 1 from public.events where id = p ->> 'id') then
    raise exception 'event_exists' using errcode = '22023'; end if;
  insert into public.events (id, name, price, opens_at, closes_at, hold_minutes, promote_minutes)
  values (p ->> 'id', p ->> 'name', (p ->> 'price')::integer, (p ->> 'opens_at')::timestamptz, (p ->> 'closes_at')::timestamptz,
    coalesce((p ->> 'hold_minutes')::integer, 15), coalesce((p ->> 'promote_minutes')::integer, 720))
  on conflict (id) do update set name = excluded.name, price = excluded.price, opens_at = excluded.opens_at, closes_at = excluded.closes_at,
    hold_minutes = excluded.hold_minutes, promote_minutes = coalesce((p ->> 'promote_minutes')::integer, public.events.promote_minutes);
end $$;

create or replace function public.admin_save_slot(p_event text, p_id bigint, p_label text, p_capacity integer) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public._need_lead();
  if p_id is null then
    insert into public.slots (event_id, label, capacity) values (p_event, btrim(p_label), p_capacity);
  else
    perform 1 from public.slots where id = p_id for update;
    -- lowering below the seats already taken keeps those people; it just stops new ones
    update public.slots set label = btrim(p_label), capacity = p_capacity where id = p_id and event_id = p_event;
    perform public._settle(p_id);
  end if;
end $$;

create or replace function public.admin_tester(p_email text, p_add boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public._need_lead();
  if p_add then insert into public.testers values (lower(btrim(p_email))) on conflict do nothing;
  else delete from public.testers where email = lower(btrim(p_email)); end if;
end $$;

create or replace function public.admin_payment() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public._need_lead();
  return (select jsonb_build_object('id', upi_id, 'name', upi_name) from public.settings);
end $$;

create or replace function public.admin_save_payment(p_upi text, p_name text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public._need_lead();
  if btrim(p_upi) !~ '^[A-Za-z0-9._-]{2,}@[A-Za-z0-9.-]{2,}$' then raise exception 'bad_upi' using errcode = '22023'; end if;
  if length(btrim(coalesce(p_name, ''))) < 2 then raise exception 'bad_payee' using errcode = '22023'; end if;
  update public.settings set upi_id = btrim(p_upi), upi_name = btrim(p_name);
end $$;

create or replace function public.admin_remove_slot(p_id bigint) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public._need_lead();
  perform 1 from public.slots where id = p_id for update;
  if exists (select 1 from public.bookings where slot_id = p_id) then raise exception 'has_bookings' using errcode = '22023'; end if;
  delete from public.slots where id = p_id;
end $$;

create or replace function public.admin_remove_event(p_id text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public._need_lead();
  perform 1 from public.slots where event_id = p_id order by id for update;
  if exists (select 1 from public.bookings where event_id = p_id) then raise exception 'has_bookings' using errcode = '22023'; end if;
  delete from public.slots where event_id = p_id;
  delete from public.events where id = p_id;
end $$;
