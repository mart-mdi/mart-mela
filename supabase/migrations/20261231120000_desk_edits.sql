-- The desk edits everything itself: where payments go, and removing slots or events.

create function public.admin_payment() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public._need_admin();
  return (select jsonb_build_object('id', upi_id, 'name', upi_name) from public.settings);
end $$;

create function public.admin_save_payment(p_upi text, p_name text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public._need_admin();
  if btrim(p_upi) !~ '^[A-Za-z0-9._-]{2,}@[A-Za-z0-9.-]{2,}$' then raise exception 'bad_upi' using errcode = '22023'; end if;
  if length(btrim(coalesce(p_name, ''))) < 2 then raise exception 'bad_payee' using errcode = '22023'; end if;
  update public.settings set upi_id = btrim(p_upi), upi_name = btrim(p_name);
end $$;

-- Anything that has ever been booked stays: the record of who booked and paid must not vanish.
create function public.admin_remove_slot(p_id bigint) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public._need_admin();
  perform 1 from public.slots where id = p_id for update;
  if exists (select 1 from public.bookings where slot_id = p_id) then raise exception 'has_bookings' using errcode = '22023'; end if;
  delete from public.slots where id = p_id;
end $$;

create function public.admin_remove_event(p_id text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public._need_admin();
  perform 1 from public.slots where event_id = p_id order by id for update;
  if exists (select 1 from public.bookings where event_id = p_id) then raise exception 'has_bookings' using errcode = '22023'; end if;
  delete from public.slots where event_id = p_id;
  delete from public.events where id = p_id;
end $$;

revoke execute on function public.admin_payment(), public.admin_save_payment(text, text), public.admin_remove_slot(bigint), public.admin_remove_event(text) from public, anon, authenticated;
grant execute on function public.admin_payment(), public.admin_save_payment(text, text), public.admin_remove_slot(bigint), public.admin_remove_event(text) to authenticated;
