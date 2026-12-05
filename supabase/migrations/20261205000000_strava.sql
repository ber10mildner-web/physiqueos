-- Strava connection (official OAuth). Visely stores ONLY the connection here:
-- encrypted tokens and the athlete's name. Activities, routes and stats are never
-- saved: they are fetched live from Strava when the user opens a session
-- (Strava API policy: own data only, no long-term storage, no AI use).
-- The browser may read the status columns but never the encrypted tokens.
-- Run once in the Supabase SQL Editor. Safe to run twice.

create table if not exists public.strava_connections (
  user_id uuid primary key references auth.users (id) on delete cascade,
  athlete_id bigint not null,
  athlete_name text check (char_length(athlete_name) <= 200),
  enc_tokens text not null,
  scope text,
  status text not null default 'ok' check (status in ('ok', 'error')),
  last_error text check (char_length(last_error) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.strava_connections enable row level security;

drop policy if exists "strava: read own" on public.strava_connections;
create policy "strava: read own" on public.strava_connections
  for select to authenticated using (user_id = (select auth.uid()));

revoke all on public.strava_connections from anon, authenticated;
grant select (user_id, athlete_name, status, last_error, created_at) on public.strava_connections to authenticated;
grant all on public.strava_connections to service_role;
