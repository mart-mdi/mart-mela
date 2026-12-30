-- Chrome on Android judges a notification by its words and hides the ones that read like spam.
-- So each one says who it is from and names the booking, and none of them pushes the reader to act.
create or replace function public._booking_news() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := new.user_id; v_event text; v_what text; v_title text; v_body text;
begin
  if v_user is null and new.added_by is not null then select user_id into v_user from public.profiles where email = new.email; end if;
  if v_user is null then return null; end if;
  select e.name, e.name || ', ' || s.label || coalesce(', ' || public._clock(s.starts_at), '') into v_event, v_what
    from public.slots s join public.events e on e.id = s.event_id where s.id = new.slot_id;
  if old.status = 'waitlist' and new.status = 'held' then
    v_title := 'MART Mela: your ' || v_event || ' waitlist seat'; v_body := v_what || ' is held for you until ' || public._clock(new.hold_until) || '. The fee is ₹' || new.amount || '.';
  elsif old.status = 'waitlist' and new.status = 'confirmed' then
    v_title := 'MART Mela: ' || v_event || ' confirmed'; v_body := 'You moved up from the waitlist to ' || v_what || '. Your pass is in My passes.';
  elsif old.status = 'review' and new.status = 'confirmed' then
    v_title := 'MART Mela: ' || v_event || ' confirmed'; v_body := 'MART checked your payment for ' || v_what || '. Your pass is in My passes.';
  elsif old.status = 'review' and new.status = 'rejected' then
    v_title := 'MART Mela: ' || v_event || ' booking not confirmed'; v_body := 'MART could not match your payment for ' || v_what || ', so the seat was released. If you did pay, talk to the MART team.';
  elsif new.status = 'cancelled' and new.decided_by is not null then
    v_title := 'MART Mela: ' || v_event || ' booking cancelled'; v_body := 'MART cancelled ' || v_what || '. Talk to the MART team if you did not expect that.';
  else return null; end if;
  perform public._notify(v_user, new.id || ':' || new.status, v_title, v_body, coalesce(case when new.status = 'held' then new.hold_until end, now() + interval '6 hours'));
  return null;
end $$;

create or replace function public.reminders() returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public._notify(f.user_id, 'open:' || e.id || ':' || extract(epoch from e.opens_at)::bigint,
      'MART Mela: ' || e.name || ' booking at ' || public._clock(e.opens_at), 'You asked for a reminder when ' || e.name || ' slots open.', e.opens_at + interval '10 minutes')
    from public.events e join public.follows f on f.event_id = e.id
    where e.opens_at > now() and e.opens_at <= now() + interval '10 minutes'
      and not exists (select 1 from public.bookings b where b.event_id = e.id and b.user_id = f.user_id and b.status in ('held', 'review', 'confirmed', 'waitlist'));
  perform public._notify(coalesce(b.user_id, p.user_id), 'start:' || b.id || ':' || extract(epoch from s.starts_at)::bigint,
      'MART Mela: ' || e.name || ' at ' || public._clock(s.starts_at), 'You are booked in ' || s.label || ' at MDI Gurgaon. Your pass is in My passes.', s.starts_at + interval '5 minutes')
    from public.slots s join public.events e on e.id = s.event_id join public.bookings b on b.slot_id = s.id
      left join public.profiles p on b.user_id is null and b.added_by is not null and p.email = b.email
    where s.starts_at > now() and s.starts_at <= now() + interval '30 minutes' and b.status = 'confirmed' and b.checked_in_at is null
      and coalesce(b.user_id, p.user_id) is not null;
end $$;

create or replace function public.push_test() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public._allowed() then raise exception 'not_allowed'; end if;
  perform public._notify(auth.uid(), 'test:' || to_char(now(), 'YYYYMMDDHH24MI'), 'MART Mela: test for ' || coalesce((select split_part(name, ' ', 1) from public.profiles where user_id = auth.uid()), 'you'), 'You asked for this test from the MART Mela booking page.', now() + interval '10 minutes'); -- one a minute at most
end $$;
