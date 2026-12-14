-- Adds accounts (nickname + password) to an existing database.
-- Paste into Supabase → SQL Editor → New query → Run. Safe to run more than once.

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  nickname text not null unique,       -- stored lowercase
  password_hash text not null,         -- scrypt "salt:hash", never the plain password
  created_at timestamptz not null default now()
);
alter table users enable row level security;

-- Each deck belongs to one user. Existing decks start with no owner;
-- the first account created claims them.
alter table decks add column if not exists user_id uuid references users (id) on delete cascade;
create index if not exists decks_user_idx on decks (user_id);

notify pgrst, 'reload schema';
