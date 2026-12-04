-- Short app tour on the first visit of the start page (which tab holds what).
-- null = not seen yet: everyone, existing accounts included, sees it once.
-- Finished or skipped sets the time; replay from Profile -> Help never resets it.
alter table public.profiles add column if not exists tour_done_at timestamptz;
