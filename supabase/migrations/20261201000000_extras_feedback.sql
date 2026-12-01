-- Launch prep: a calmer start for new accounts, and feedback from testers.
-- Run once in the Supabase SQL Editor after the earlier migrations.

-- 1. Extras: side areas are off for new accounts and can be switched on in the settings.
--    show_wellbeing: skin, medications and supplements on the body page
--    show_health:    sleep, resting pulse etc. (Garmin or typed in) on the body page and the Garmin link
alter table public.profiles
  add column if not exists show_wellbeing boolean not null default false,
  add column if not exists show_health boolean not null default false;

-- Accounts that exist today keep everything they had.
update public.profiles set show_wellbeing = true, show_health = true;

-- 2. Feedback from inside the app. Users can write and read their own messages;
--    read all of them in the Supabase Table Editor, e.g.:
--    select created_at, page, message from public.feedback order by created_at desc;
create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  message text not null check (char_length(message) between 1 and 2000),
  page text check (page is null or char_length(page) <= 200),
  created_at timestamptz not null default now()
);

alter table public.feedback enable row level security;

drop policy if exists "feedback: insert own" on public.feedback;
create policy "feedback: insert own" on public.feedback for insert to authenticated
  with check (user_id = (select auth.uid()));
drop policy if exists "feedback: read own" on public.feedback;
create policy "feedback: read own" on public.feedback for select to authenticated
  using (user_id = (select auth.uid()));

grant select, insert on public.feedback to authenticated;
grant all on public.feedback to service_role;
revoke all on public.feedback from anon;
