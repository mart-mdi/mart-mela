-- What "My passes" needs: passes MART added by hand, and bookings MART cancelled.

-- Mine if I booked it, or if MART added it for my Google account's email. Never by roll number:
-- anyone can type someone else's.
create function public._mine(b public.bookings) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(b.user_id = auth.uid() or (b.user_id is null and b.added_by is not null and b.email = public._email()), false)
$$;
revoke execute on function public._mine(public.bookings) from public, anon, authenticated;

create or replace function public._booking_json(b public.bookings) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', b.id, 'event', b.event_id, 'slot', b.slot_id, 'status', b.status,
    'hold_until', b.hold_until, 'amount', b.amount, 'code', b.code, 'checked_in', b.checked_in_at is not null, 'by_mart', b.added_by is not null,
    'ahead', case when b.status = 'waitlist' then
      (select count(*) from public.bookings w where w.slot_id = b.slot_id and w.status = 'waitlist' and w.seq < b.seq) end)
$$;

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
      where public._mine(b)
        and (b.status in ('held', 'review', 'confirmed', 'waitlist', 'rejected', 'expired') or (b.status = 'cancelled' and b.decided_by is not null))));
end $$;

create or replace function public.claim(p_slot bigint) returns jsonb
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
  if v_b.id is not null then
    -- MART added this roll number by hand, or it is not really theirs: never hand over that pass
    if not public._mine(v_b) then raise exception 'already_booked' using errcode = '22023'; end if;
    return public._booking_json(v_b);
  end if;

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
    if not public._mine(v_b) then raise exception 'already_booked' using errcode = '22023'; end if;
  end if;
  return public._booking_json(v_b);
end $$;

drop function public.admin_add(bigint, text, text, text);
create function public.admin_add(p_slot bigint, p_name text, p_roll text, p_phone text, p_email text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_s public.slots; v_used integer; v_b public.bookings;
begin
  perform public._need_admin();
  select * into v_s from public.slots where id = p_slot for update;
  if v_s.id is null then raise exception 'no_slot' using errcode = '22023'; end if;
  perform public._settle(p_slot);
  select count(*) into v_used from public.bookings where slot_id = p_slot and status in ('held', 'review', 'confirmed');
  if v_used >= v_s.capacity then raise exception 'full' using errcode = '22023'; end if;
  insert into public.bookings (event_id, slot_id, name, roll_no, phone, email, status, added_by)
  values (v_s.event_id, p_slot, btrim(p_name), upper(regexp_replace(p_roll, '\s', '', 'g')), nullif(p_phone, ''), nullif(lower(btrim(p_email)), ''), 'confirmed', public._email())
  on conflict do nothing returning * into v_b;
  if v_b.id is null then raise exception 'already_booked' using errcode = '22023'; end if;
  return public._booking_json(v_b);
end $$;
revoke execute on function public.admin_add(bigint, text, text, text, text) from public, anon, authenticated;
grant execute on function public.admin_add(bigint, text, text, text, text) to authenticated;
