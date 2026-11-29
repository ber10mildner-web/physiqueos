-- Sigma: weekly summary (switch in the settings, push on Sundays), the
-- first-start guide that connects Claude, and machine-specific cardio values.
-- Run once in the Supabase SQL Editor after the earlier migrations.

-- Off by default: nobody gets a notification they did not ask for.
alter table public.profiles add column if not exists weekly_summary boolean not null default false;

-- Set when the user finished or skipped the first-start guide. Existing
-- accounts count as done, so only new sign-ups see it (it stays at /willkommen).
alter table public.profiles add column if not exists onboarded_at timestamptz;
update public.profiles set onboarded_at = now() where onboarded_at is null;

-- Web push subscriptions, one per phone/browser. Only the push service
-- address and its keys are stored (no device names, nothing else).
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  endpoint text not null check (char_length(endpoint) <= 1000),
  p256dh text not null check (char_length(p256dh) <= 200),
  auth text not null check (char_length(auth) <= 100),
  created_at timestamptz not null default now(),
  unique (user_id, endpoint)
);

alter table public.push_subscriptions enable row level security;

drop policy if exists "push_subscriptions: own rows" on public.push_subscriptions;
create policy "push_subscriptions: own rows" on public.push_subscriptions for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Privileges (newer Supabase projects do not grant these automatically)
grant select, insert, update, delete on public.push_subscriptions to authenticated;
grant all on public.push_subscriptions to service_role;
revoke all on public.push_subscriptions from anon;

-- Cardio values typed in from the machine display, depending on the machine
-- (bike/cross trainer: resistance and watts; rower: metres and watts).
-- Treadmill speed and incline use the existing speed_kmh / incline_pct columns.
alter table public.cardio_sessions
  add column if not exists machine_resistance numeric(4, 1) check (machine_resistance >= 0 and machine_resistance <= 40),
  add column if not exists machine_watts integer check (machine_watts between 0 and 2000),
  add column if not exists machine_meters integer check (machine_meters between 0 and 100000);
