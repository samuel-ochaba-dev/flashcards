-- One-off update for a database created with the old (quiz) schema.sql.
-- Paste into Supabase → SQL Editor → New query → Run. Safe to run more than once.

alter table cards add column if not exists answer text not null default '';

-- Copy each card's correct option text into the new answer column.
do $$
begin
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'cards' and column_name = 'options') then
    update cards c
    set answer = coalesce(
      (select o->>'text' from jsonb_array_elements(c.options) o
       where o->>'id' = c.correct_option_id limit 1), '')
    where c.answer = '';
  end if;
end $$;

alter table cards
  drop column if exists options,
  drop column if exists correct_option_id,
  drop column if exists hint,
  drop column if exists correct_feedback,
  drop column if exists incorrect_feedback,
  drop column if exists explanation;

notify pgrst, 'reload schema';
