-- Supabase only (the local test Postgres has no pg_cron): run once, after the migrations.
create extension if not exists pg_cron;
select cron.schedule('mela-sweep', '* * * * *', 'select public.sweep()');
