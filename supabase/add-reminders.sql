-- Adds reminders: per-card schedule + push subscriptions.
-- Paste into Supabase → SQL Editor → New query → Run. Safe to run more than once.

alter table cards add column if not exists due_at timestamptz;                 -- next reminder (null = not scheduled)
alter table cards add column if not exists interval_minutes int not null default 0; -- spaced-repetition interval
alter table cards add column if not exists notified_at timestamptz;            -- when a push was sent for due_at
create index if not exists cards_due_idx on cards (due_at) where due_at is not null;

create table if not exists push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
create index if not exists push_subscriptions_user_idx on push_subscriptions (user_id);
alter table push_subscriptions enable row level security;

notify pgrst, 'reload schema';
