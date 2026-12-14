-- Study features: study profile, the shared concept map, the AI tutor, practice questions, mock exams.
-- Paste into Supabase → SQL Editor → New query → Run. Safe to run more than once.

-- Study profile on each account
alter table users add column if not exists track text;                         -- jamb | waec | neco | uni | other
alter table users add column if not exists subjects text[] not null default '{}'; -- subject ids (see lib/syllabus.ts)
alter table users add column if not exists exam_date date;
alter table users add column if not exists target_score int;
alter table users add column if not exists is_adult boolean;                   -- false = under 18
alter table users add column if not exists guardian_ok boolean not null default false;

-- Decks can belong to a subject; "auto" decks are filled by the tutor
alter table decks add column if not exists subject text;
alter table decks add column if not exists auto boolean not null default false;

-- University courses (their topic list is built from the outline the student brings)
create table if not exists courses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users (id) on delete cascade,
  title text not null,
  topics jsonb not null default '[]',   -- [{ "id": "slug", "name": "…" }]
  created_at timestamptz not null default now()
);
create index if not exists courses_user_idx on courses (user_id);

-- The shared concept map: every student's gaps make it better for everyone
create table if not exists concepts (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,             -- "<subject>:<slug>", e.g. "mathematics:indices"
  subject text not null default 'general',
  name text not null,
  summary text,
  created_at timestamptz not null default now()
);
create table if not exists concept_edges (
  concept_id uuid not null references concepts (id) on delete cascade,
  prereq_id uuid not null references concepts (id) on delete cascade,
  primary key (concept_id, prereq_id)
);
-- AI-written content per concept (lesson, quick check), written once and reused by every student
create table if not exists concept_content (
  concept_id uuid not null references concepts (id) on delete cascade,
  kind text not null,                   -- lesson | probe
  data jsonb not null,
  model text,
  created_at timestamptz not null default now(),
  primary key (concept_id, kind)
);

-- What each student understands (0..1 per concept)
create table if not exists mastery (
  user_id uuid not null references users (id) on delete cascade,
  concept_id uuid not null references concepts (id) on delete cascade,
  score real not null default 0,
  seen int not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, concept_id)
);

-- What students bring: a page photo, PDF, notes, a question they got wrong, a written answer to mark
create table if not exists materials (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users (id) on delete cascade,
  kind text not null,                   -- photo | pdf | text | wrong | topic | theory
  subject text,
  topic text,
  title text not null,
  body text not null default '',        -- the text read from it (photos and PDFs are not stored)
  result jsonb,                         -- e.g. the marking of a theory answer
  created_at timestamptz not null default now()
);
create index if not exists materials_user_idx on materials (user_id, created_at desc);

-- Tutor sessions: check → find the gap → repair → re-check
create table if not exists study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users (id) on delete cascade,
  material_id uuid references materials (id) on delete set null,
  subject text,
  topic text,
  title text not null,
  state jsonb not null,
  status text not null default 'active', -- active | done
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists study_sessions_user_idx on study_sessions (user_id, updated_at desc);

-- Shared practice questions (multiple choice), tagged by subject and topic
create table if not exists questions (
  id uuid primary key default gen_random_uuid(),
  subject text not null,
  topic text not null,
  stem text not null,
  options jsonb not null,               -- ["…", "…", "…", "…"]
  answer int not null,                  -- index into options
  explanation text not null default '',
  source text not null default 'ai',
  model text,
  reviewed boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists questions_topic_idx on questions (subject, topic);

create table if not exists mocks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users (id) on delete cascade,
  exam text not null,
  subjects text[] not null,
  question_ids uuid[] not null,
  answers jsonb not null default '{}',  -- { "<question id>": option index }
  duration_seconds int not null,
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  result jsonb
);
create index if not exists mocks_user_idx on mocks (user_id, started_at desc);

create table if not exists attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users (id) on delete cascade,
  question_id uuid not null references questions (id) on delete cascade,
  chosen int not null,
  correct boolean not null,
  mock_id uuid references mocks (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists attempts_user_idx on attempts (user_id, created_at desc);

-- Every AI call: for cost tracking and the daily limit per student
create table if not exists ai_usage (
  id bigserial primary key,
  user_id uuid references users (id) on delete cascade,
  task text not null,
  model text not null,
  input_tokens int not null default 0,
  output_tokens int not null default 0,
  cache_read_tokens int not null default 0,
  cache_write_tokens int not null default 0,
  cost_usd numeric(10, 6) not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists ai_usage_user_idx on ai_usage (user_id, created_at desc);

-- Same as the other tables: the app talks to the database with the server-only key, so no policies are needed.
alter table courses enable row level security;
alter table concepts enable row level security;
alter table concept_edges enable row level security;
alter table concept_content enable row level security;
alter table mastery enable row level security;
alter table materials enable row level security;
alter table study_sessions enable row level security;
alter table questions enable row level security;
alter table mocks enable row level security;
alter table attempts enable row level security;
alter table ai_usage enable row level security;

notify pgrst, 'reload schema';
