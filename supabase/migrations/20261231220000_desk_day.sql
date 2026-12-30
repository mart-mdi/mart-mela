-- The desk as a control room: live numbers per slot, checking in at one event's door, and a shared job list.

create table public.jobs (
  id bigint generated always as identity primary key,
  title text not null check (length(title) between 2 and 200),
  place text check (length(place) <= 80),
  owner text check (length(owner) <= 80),
  urgent boolean not null default false,
  created_by text, created_at timestamptz not null default now(),
  done_by text, done_at timestamptz
);
alter table public.jobs enable row level security;
revoke all on public.jobs from anon, authenticated;

-- Small on purpose: every open desk asks for this twice a minute. The full list of people is admin_state().
create function public.desk_today() returns jsonb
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
          'slots', (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'label', s.label, 'capacity', s.capacity,
              'taken', coalesce(n.taken, 0), 'waiting', coalesce(n.waiting, 0), 'to_check', coalesce(n.to_check, 0),
              'confirmed', coalesce(n.confirmed, 0), 'here', coalesce(n.here, 0)) order by s.sort, s.id), '[]')
            from public.slots s left join n on n.slot_id = s.id where s.event_id = e.id)) order by e.sort, e.name), '[]') from public.events e),
      'jobs', (select coalesce(jsonb_agg(to_jsonb(j) order by j.done_at desc nulls first, j.urgent desc, j.id), '[]') from public.jobs j)));
end $$;

-- p_event: the door the volunteer is standing at. A pass for another event is left unused.
create function public.desk_check_in(p_code text, p_event text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_b public.bookings; v_r jsonb;
begin
  perform public._need_admin();
  select * into v_b from public.bookings where code = upper(btrim(p_code));
  if v_b.id is null then raise exception 'no_booking' using errcode = '22023'; end if;
  if p_event is not null and v_b.event_id <> p_event then
    return jsonb_build_object('ok', false, 'elsewhere', true, 'status', v_b.status, 'name', v_b.name, 'roll', v_b.roll_no, 'checked_in_at', v_b.checked_in_at,
      'event', (select name from public.events where id = v_b.event_id), 'slot', (select label from public.slots where id = v_b.slot_id));
  end if;
  v_r := public.admin_check_in(p_code);
  return v_r || jsonb_build_object('elsewhere', false);
end $$;

create function public.desk_undo_check_in(p_booking uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public._need_admin();
  update public.bookings set checked_in_at = null, checked_in_by = null where id = p_booking and checked_in_at is not null;
  if not found then raise exception 'cannot_change' using errcode = '22023'; end if;
end $$;

-- p: [{title, place, owner, urgent}, ...]
create function public.jobs_add(p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public._need_admin();
  if (select count(*) from public.jobs) + jsonb_array_length(p) > 300 then raise exception 'too_many_jobs' using errcode = '22023'; end if;
  insert into public.jobs (title, place, owner, urgent, created_by)
    select btrim(j ->> 'title'), nullif(btrim(j ->> 'place'), ''), nullif(btrim(j ->> 'owner'), ''), coalesce((j ->> 'urgent')::boolean, false), public._email()
    from jsonb_array_elements(p) j;
end $$;

create function public.job_done(p_id bigint, p_done boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public._need_admin();
  update public.jobs set done_at = case when p_done then now() end, done_by = case when p_done then public._email() end where id = p_id;
end $$;

-- a lead, or whoever added it
create function public.job_remove(p_id bigint) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public._need_admin();
  delete from public.jobs where id = p_id and (public._is_lead() or created_by = public._email());
  if not found then raise exception 'not_lead' using errcode = '42501'; end if;
end $$;

revoke execute on function public.desk_today(), public.desk_check_in(text, text), public.desk_undo_check_in(uuid), public.jobs_add(jsonb),
  public.job_done(bigint, boolean), public.job_remove(bigint) from public, anon, authenticated;
grant execute on function public.desk_today(), public.desk_check_in(text, text), public.desk_undo_check_in(uuid), public.jobs_add(jsonb),
  public.job_done(bigint, boolean), public.job_remove(bigint) to authenticated;
