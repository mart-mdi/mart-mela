-- Fixes from the booking review. Run after desk_edits.

-- A pass is only ever shown to the account that booked it.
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
    if v_b.user_id is distinct from auth.uid() then raise exception 'already_booked' using errcode = '22023'; end if;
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
    if v_b.user_id is distinct from auth.uid() then raise exception 'already_booked' using errcode = '22023'; end if;
  end if;
  return public._booking_json(v_b);
end $$;

-- A missing UPI reference used to slip past the 12-digit check.
create or replace function public.submit_payment(p_booking uuid, p_utr text, p_screenshot text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_slot bigint; v_b public.bookings;
begin
  perform public._need_student();
  if p_utr is null or p_utr !~ '^[0-9]{12}$' then raise exception 'bad_utr' using errcode = '22023'; end if;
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

-- Adding an event with a name already in use overwrote the first one. Also: the time to pay after
-- moving up from the waitlist is now the desk's to set.
create or replace function public.admin_save_event(p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public._need_admin();
  if (p ->> 'is_new')::boolean and exists (select 1 from public.events where id = p ->> 'id') then
    raise exception 'event_exists' using errcode = '22023'; end if;
  insert into public.events (id, name, price, opens_at, closes_at, hold_minutes, promote_minutes)
  values (p ->> 'id', p ->> 'name', (p ->> 'price')::integer, (p ->> 'opens_at')::timestamptz, (p ->> 'closes_at')::timestamptz,
    coalesce((p ->> 'hold_minutes')::integer, 15), coalesce((p ->> 'promote_minutes')::integer, 720))
  on conflict (id) do update set name = excluded.name, price = excluded.price, opens_at = excluded.opens_at, closes_at = excluded.closes_at,
    hold_minutes = excluded.hold_minutes, promote_minutes = coalesce((p ->> 'promote_minutes')::integer, public.events.promote_minutes);
end $$;

-- The site tells people to ask MART when their roll number is taken or mistyped; this is how MART fixes it.
create function public.admin_fix_roll(p_old text, p_new text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_old text := upper(regexp_replace(coalesce(p_old, ''), '\s', '', 'g')); v_new text := upper(regexp_replace(coalesce(p_new, ''), '\s', '', 'g')); v_user uuid;
begin
  perform public._need_admin();
  select user_id into v_user from public.profiles where roll_no = v_old;
  if v_user is null then raise exception 'no_roll' using errcode = '22023'; end if;
  if exists (select 1 from public.profiles where roll_no = v_new and user_id <> v_user) then raise exception 'roll_taken' using errcode = '22023'; end if;
  update public.profiles set roll_no = v_new where user_id = v_user;
  update public.bookings set roll_no = v_new where user_id = v_user;
end $$;
revoke execute on function public.admin_fix_roll(text, text) from public, anon, authenticated;
grant execute on function public.admin_fix_roll(text, text) to authenticated;

-- The every-minute sweep queued behind a busy slot while holding all the others, freezing them too.
-- A busy slot needs no sweep: whoever holds it settles it.
create or replace function public.sweep() returns void
language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  for r in select distinct slot_id from public.bookings
    where (status = 'held' and hold_until < now()) or status = 'waitlist' order by slot_id loop
    perform 1 from public.slots where id = r.slot_id for update skip locked;
    if found then perform public._settle(r.slot_id); end if;
  end loop;
end $$;
