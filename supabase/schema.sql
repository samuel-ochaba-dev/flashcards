-- Fresh setup: paste this whole file into Supabase → SQL Editor → New query → Run.
-- (Already set up with an older version? Run the other .sql files in this folder instead.)
-- For reminders, also run schedule-reminders.sql once the app is deployed.

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  nickname text not null unique,       -- stored lowercase
  password_hash text not null,         -- scrypt "salt:hash", never the plain password
  created_at timestamptz not null default now()
);

create table if not exists decks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users (id) on delete cascade, -- owner
  title text not null,
  description text,
  created_at timestamptz not null default now()
);

create table if not exists cards (
  id uuid primary key default gen_random_uuid(),
  deck_id uuid not null references decks (id) on delete cascade,
  position int not null default 0,
  prompt text not null,                  -- front
  answer text not null default '',       -- back
  due_at timestamptz,                    -- next reminder (null = not scheduled)
  interval_minutes int not null default 0, -- spaced-repetition interval
  notified_at timestamptz                -- when a push was sent for due_at
);

create table if not exists push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

create index if not exists decks_user_idx on decks (user_id);
create index if not exists cards_deck_position_idx on cards (deck_id, position);
create index if not exists cards_due_idx on cards (due_at) where due_at is not null;
create index if not exists push_subscriptions_user_idx on push_subscriptions (user_id);

-- No policies needed. The app uses the service role key, which bypasses RLS.
-- Turning RLS on only blocks the public "anon" key from reading or editing your data.
alter table users enable row level security;
alter table decks enable row level security;
alter table cards enable row level security;
alter table push_subscriptions enable row level security;

-- Seed: one example deck with no owner yet. The first account created gets it.
with d as (
  insert into decks (title, description)
  values ('Levels of Abstraction in Computing',
          'The five levels of a computer system and the fields that cover them')
  returning id
)
insert into cards (deck_id, position, prompt, answer)
select d.id, 0, 'Which field covers all five levels?', 'Information Technology'
from d;
