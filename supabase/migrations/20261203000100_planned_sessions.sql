-- Visely: training plan sessions (e.g. written by Claude through the connector from
-- the user's sport goal). One row per planned session and day; shown on the start
-- page and the training page next to what was actually done.
-- Run once in the Supabase SQL Editor after 20261203000000_sport_profile.sql. Safe to run again.

create table if not exists public.planned_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  session_date date not null,
  activity text not null
    check (activity in ('run', 'bike', 'swim', 'walk', 'row', 'hike', 'strength', 'mobility', 'rest', 'race', 'other')),
  title text not null check (char_length(title) between 1 and 120),
  details text check (details is null or char_length(details) <= 1000),
  duration_min integer check (duration_min is null or duration_min between 0 and 1440),
  distance_km numeric(6, 2) check (distance_km is null or distance_km between 0 and 1000),
  intensity text check (intensity is null or intensity in ('easy', 'moderate', 'hard', 'race')),
  source text not null default 'claude' check (source in ('manual', 'claude')),
  created_at timestamptz not null default now()
);

create index if not exists planned_sessions_user_date on public.planned_sessions (user_id, session_date);

alter table public.planned_sessions enable row level security;

drop policy if exists "planned_sessions: own rows" on public.planned_sessions;
create policy "planned_sessions: own rows" on public.planned_sessions for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Privileges (newer Supabase projects do not grant these automatically)
grant select, insert, update, delete on public.planned_sessions to authenticated;
grant all on public.planned_sessions to service_role;
revoke all on public.planned_sessions from anon;
