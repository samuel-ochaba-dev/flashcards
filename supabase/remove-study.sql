-- Removes the old study features (tutor, syllabus, practice questions, mock exams, answer marking),
-- which the app no longer has. Undoes add-study.sql. Your decks, cards, reminders and accounts are kept.
-- Paste into Supabase → SQL Editor → New query → Run. Safe to run more than once.
-- This deletes that data for good. Download a backup first if you might want it later
-- (Supabase → Database → Backups).

begin;

-- Tables, children before the tables they point at. No "cascade", so nothing else can be dropped by accident.
drop table if exists attempts;
drop table if exists mocks;
drop table if exists questions;
drop table if exists study_sessions;
drop table if exists materials;
drop table if exists mastery;
drop table if exists concept_content;
drop table if exists concept_edges;
drop table if exists concepts;
drop table if exists courses;
drop table if exists ai_usage;

-- The study profile on each account
alter table users drop column if exists track;
alter table users drop column if exists subjects;
alter table users drop column if exists exam_date;
alter table users drop column if exists target_score;
alter table users drop column if exists is_adult;
alter table users drop column if exists guardian_ok;

-- Deck links to subjects. Decks the tutor made stay as ordinary decks, with their cards.
alter table decks drop column if exists subject;
alter table decks drop column if exists auto;

commit;

notify pgrst, 'reload schema';
