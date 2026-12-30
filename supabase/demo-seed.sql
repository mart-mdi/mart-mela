-- Placeholder events for the MART-only demo. Seats, slots and prices are made up: MART sets the real ones on the desk.
insert into public.events (id, name, price, opens_at, sort) values
  ('laser-tag', 'Laser Tag', 100, now(), 1), ('paintball', 'Paintball', 100, now(), 2),
  ('vr-games', 'VR Games', 0, now(), 3), ('ps5', 'PlayStation 5', 0, now() + interval '1 day', 4),
  ('bull-ride', 'Bull Ride', 0, null, 5);
insert into public.slots (event_id, label, capacity, sort)
  select e.id, 'Slot ' || n, c.cap, n from (values ('laser-tag', 10), ('paintball', 10), ('vr-games', 2), ('ps5', 4), ('bull-ride', 10)) c (id, cap)
  join public.events e on e.id = c.id cross join generate_series(1, 3) n;
