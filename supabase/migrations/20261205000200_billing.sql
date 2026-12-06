-- Visely Pro (paid plan), prepared but switched off until BILLING_ENABLED=true.
--
-- One row per user in public.billing. Users can READ their own row (the app
-- shows the plan), but nobody can write it through the API: only the server
-- (service role) changes it, from the Stripe webhook or from SQL in the
-- dashboard. That way nobody can give themselves Pro.
--
--   comp            Pro for free, forever (owner, family, early testers)
--   trial_ends_at   Pro trial without a card; new accounts get 14 days
--   customer_id …   the Stripe customer and subscription (Managed Payments)

create table if not exists public.billing (
  user_id uuid primary key references auth.users (id) on delete cascade,
  comp boolean not null default false,
  trial_ends_at timestamptz,
  -- account e-mail at checkout, so a cancellation via /kuendigen finds the contract
  email text,
  customer_id text unique,
  subscription_id text unique,
  -- Stripe subscription status: trialing, active, past_due, canceled, unpaid, incomplete, …
  status text,
  plan text check (plan is null or plan in ('monthly', 'yearly', 'founder')),
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  updated_at timestamptz not null default now()
);

create index if not exists billing_email_idx on public.billing (lower(email));

alter table public.billing enable row level security;

drop policy if exists "billing: read own" on public.billing;
create policy "billing: read own" on public.billing for select to authenticated using (user_id = (select auth.uid()));

revoke all on public.billing from anon, authenticated;
grant select on public.billing to authenticated;
grant all on public.billing to service_role;

-- New accounts start with a 14-day trial (only matters once billing is on).
create or replace function public.handle_new_profile_billing()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.billing (user_id, trial_ends_at)
  values (new.id, now() + interval '14 days')
  on conflict (user_id) do nothing;
  return new;
end;
$$;

revoke all on function public.handle_new_profile_billing() from public, anon, authenticated;

drop trigger if exists profiles_billing on public.profiles;
create trigger profiles_billing after insert on public.profiles
  for each row execute function public.handle_new_profile_billing();

-- Existing accounts get a row too. Their trial is set on launch day
-- (see docs/BILLING.md), so nothing runs out before payments are live.
insert into public.billing (user_id, trial_ends_at)
select id, now() + interval '14 days' from public.profiles
on conflict (user_id) do nothing;

-- Cancellations via the "Verträge hier kündigen" page (§ 312k BGB), kept as proof.
-- Server only: no policies, no grants for anon/authenticated.
create table if not exists public.cancellation_requests (
  id uuid primary key default gen_random_uuid(),
  -- no foreign key on purpose: the record must outlive a deleted account (proof, Art. 17 (3) b GDPR)
  user_id uuid,
  name text not null check (char_length(name) between 1 and 200),
  email text not null check (char_length(email) between 3 and 254),
  -- "ordinary" = to the end of the paid period; "extraordinary" = with a reason, checked by hand
  kind text not null default 'ordinary' check (kind in ('ordinary', 'extraordinary')),
  reason text check (reason is null or char_length(reason) <= 2000),
  -- what happened: cancelled at Stripe, no contract found, or needs manual handling
  outcome text not null check (outcome in ('cancelled', 'not_found', 'manual')),
  subscription_id text,
  effective_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.cancellation_requests enable row level security;
revoke all on public.cancellation_requests from anon, authenticated;
grant all on public.cancellation_requests to service_role;
