-- Made-up seats, slots and prices for the MART-only demo. MART changes them on the desk, under Events.
insert into public.events (id, name, price, opens_at, sort) values
  ('laser-tag', 'Laser Tag', 150, now(), 1), ('paintball', 'Paintball', 200, now(), 2),
  ('vr-games', 'VR Games', 100, now(), 3), ('ps5', 'PlayStation 5', 50, now() + interval '1 day', 4),
  ('bull-ride', 'Bull Ride', 0, now(), 5), ('balloon-shooting', 'Balloon Shooting', 0, now(), 6),
  ('air-hockey', 'Air Hockey', 0, now(), 7), ('cricket', 'Cricket Bowling Machine', 0, now(), 8),
  ('jungle-bouncy', 'Jungle Bouncy', 0, now(), 9), ('sumo-fight', 'Sumo Fight', 0, now(), 10),
  ('caricature', 'Caricature', 0, now(), 11), ('lakh-bangles', 'Lakh Bangle Maker', 0, null, 12), ('pottery', 'Pottery', 0, null, 13)
on conflict (id) do update set price = excluded.price, opens_at = excluded.opens_at, sort = excluded.sort;
insert into public.slots (event_id, label, capacity, sort)
  select c.id, 'Slot ' || n, c.cap, n
  from (values ('laser-tag', 20, 6), ('paintball', 16, 5), ('vr-games', 6, 4), ('ps5', 4, 6), ('bull-ride', 15, 3), ('balloon-shooting', 20, 3), ('air-hockey', 8, 4), ('cricket', 12, 4),
    ('jungle-bouncy', 25, 5), ('sumo-fight', 8, 5), ('caricature', 9, 5), ('lakh-bangles', 10, 5), ('pottery', 10, 5)) c (id, cap, slots)
  cross join generate_series(1, c.slots) n
on conflict (event_id, label) do update set capacity = excluded.capacity;
