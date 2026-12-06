-- Visely: several kinds of sport at once, and own sports such as volleyball.
-- profiles.sport_types:    everything picked under "Was machst du?" (e.g. gym + team).
--                          profiles.sport_type stays and holds the combined type the app works with.
-- profiles.custom_sports:  own sports the user added (e.g. "Volleyball"), max 30.
-- cardio_sessions.sport_name: the own sport of a session (activity is then 'other').
-- Run once in the Supabase SQL Editor after the earlier migrations. Safe to run again.

alter table public.profiles
  add column if not exists sport_types text[] not null default '{}'
    check (sport_types <@ array['gym', 'endurance', 'hybrid', 'team', 'general']::text[]),
  add column if not exists custom_sports text[] not null default '{}'
    check (cardinality(custom_sports) <= 30 and char_length(array_to_string(custom_sports, '')) <= 1200);

-- Carry over the single choice made so far.
update public.profiles set sport_types = array[sport_type]
  where sport_type is not null and cardinality(sport_types) = 0;

alter table public.cardio_sessions
  add column if not exists sport_name text
    check (sport_name is null or char_length(sport_name) between 1 and 40);
