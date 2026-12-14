-- Runs the reminder check every minute (free, inside Supabase), once the app is deployed.
-- 1. Replace YOUR-APP with your Vercel domain and YOUR_CRON_SECRET with CRON_SECRET from .env.local.
-- 2. Paste into Supabase → SQL Editor → New query → Run. Running it again updates the job.

create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'flashcards-reminders',
  '* * * * *',
  $$
  select net.http_post(
    url := 'https://YOUR-APP.vercel.app/api/reminders',
    headers := jsonb_build_object('Authorization', 'Bearer YOUR_CRON_SECRET', 'Content-Type', 'application/json'),
    body := '{}'::jsonb
  );
  $$
);

-- Keep the job history small (it is never cleaned up automatically).
select cron.schedule(
  'flashcards-cron-cleanup',
  '0 3 * * *',
  $$ delete from cron.job_run_details where end_time < now() - interval '1 day' $$
);

-- To stop reminders:  select cron.unschedule('flashcards-reminders');
