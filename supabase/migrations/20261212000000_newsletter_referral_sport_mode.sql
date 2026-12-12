-- ---------------------------------------------------------------------------
-- Visely (2026-12-12): sport mode, "Freunde einladen" and news by e-mail.
-- Run once in the Supabase SQL Editor after the earlier migrations. Safe to run again.
--
-- 1. profiles.nutrition_tracking: false = sport mode (only training, body and
--    recovery; the nutrition tab and cards are hidden). Default true.
-- 2. profiles.referral_code: the user's own invite code (visely.de/e/<code>).
--    Friends who sign up through it are saved with signup_source 'freunde' and
--    signup_campaign 'r-<code>' (same columns as the source tracking).
--    my_referrals() counts them for the inviter, without showing who they are.
-- 3. newsletter_subscribers: e-mail news only with double opt-in. The consent
--    (time, wording) and the confirmation click are stored as proof; every
--    e-mail carries a personal unsubscribe link (token).
-- ---------------------------------------------------------------------------

-- 1. Sport mode
alter table public.profiles
  add column if not exists nutrition_tracking boolean not null default true;

-- 2. Invite friends
alter table public.profiles
  add column if not exists referral_code text unique check (referral_code is null or referral_code ~ '^[a-z0-9]{6,12}$');

-- Where an account came from (and so who invited it) is set once at sign-up; the app can't change it later.
create or replace function public.keep_signup_source()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('authenticated', 'anon') then
    new.signup_source := old.signup_source;
    new.signup_campaign := old.signup_campaign;
    new.referral_code := coalesce(old.referral_code, new.referral_code);
  end if;
  return new;
end;
$$;
drop trigger if exists keep_signup_source on public.profiles;
create trigger keep_signup_source before update on public.profiles
  for each row execute function public.keep_signup_source();

-- Returns the caller's invite code and creates one the first time.
create or replace function public.ensure_referral_code()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code text;
  v_try int := 0;
begin
  if auth.uid() is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  select referral_code into v_code from public.profiles where id = auth.uid();
  if v_code is not null then
    return v_code;
  end if;
  loop
    v_try := v_try + 1;
    -- 7 characters without look-alikes (0/o, 1/l/i)
    select string_agg(substr('abcdefghjkmnpqrstuvwxyz23456789', 1 + floor(random() * 31)::int, 1), '') into v_code from generate_series(1, 7);
    begin
      update public.profiles set referral_code = v_code where id = auth.uid() and referral_code is null;
      exit;
    exception when unique_violation then
      if v_try > 10 then raise; end if;
    end;
  end loop;
  select referral_code into v_code from public.profiles where id = auth.uid();
  return v_code;
end;
$$;
revoke all on function public.ensure_referral_code() from public;
grant execute on function public.ensure_referral_code() to authenticated;

-- How many accounts were created with the caller's invite link (and how many of them are active, i.e. logged something).
create or replace function public.my_referrals()
returns table (joined bigint, active bigint)
language sql
stable
security definer
set search_path = ''
as $$
  with me as (select referral_code from public.profiles where id = auth.uid()),
  friends as (
    select p.id from public.profiles p, me
    where me.referral_code is not null
      and p.signup_source = 'freunde'
      and p.signup_campaign = 'r-' || me.referral_code
      and p.id <> auth.uid()
  )
  select
    (select count(*) from friends)::bigint,
    (select count(*) from friends f where exists (select 1 from public.diary_entries d where d.user_id = f.id)
       or exists (select 1 from public.workouts w where w.user_id = f.id)
       or exists (select 1 from public.cardio_sessions c where c.user_id = f.id)
       or exists (select 1 from public.weight_entries x where x.user_id = f.id))::bigint;
$$;
revoke all on function public.my_referrals() from public;
grant execute on function public.my_referrals() to authenticated;

-- 3. News by e-mail (double opt-in)
create table if not exists public.newsletter_subscribers (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  email text not null,
  token uuid not null unique default gen_random_uuid(),
  consent_at timestamptz not null default now(),
  consent_text text not null,
  confirmation_sent_at timestamptz,
  confirmed_at timestamptz,
  unsubscribed_at timestamptz
);
alter table public.newsletter_subscribers enable row level security;
revoke all on public.newsletter_subscribers from anon, authenticated;
grant select on public.newsletter_subscribers to authenticated;
grant all on public.newsletter_subscribers to service_role;
drop policy if exists "own newsletter row" on public.newsletter_subscribers;
create policy "own newsletter row" on public.newsletter_subscribers for select to authenticated using (user_id = auth.uid());

-- Ticking the box: (re)starts a pending subscription with a fresh token. Returns the token for the confirmation e-mail.
create or replace function public.newsletter_subscribe(p_consent_text text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text;
  v_token uuid;
begin
  if auth.uid() is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if coalesce(trim(p_consent_text), '') = '' or char_length(p_consent_text) > 1000 then
    raise exception 'consent text missing' using errcode = '22023';
  end if;
  select email into v_email from auth.users where id = auth.uid();
  insert into public.newsletter_subscribers (user_id, email, consent_text)
  values (auth.uid(), lower(v_email), p_consent_text)
  on conflict (user_id) do update
    set email = excluded.email,
        token = case when public.newsletter_subscribers.confirmed_at is not null and public.newsletter_subscribers.unsubscribed_at is null
                     then public.newsletter_subscribers.token else gen_random_uuid() end,
        consent_at = case when public.newsletter_subscribers.confirmed_at is not null and public.newsletter_subscribers.unsubscribed_at is null
                          then public.newsletter_subscribers.consent_at else now() end,
        consent_text = excluded.consent_text,
        confirmed_at = case when public.newsletter_subscribers.unsubscribed_at is null then public.newsletter_subscribers.confirmed_at end,
        unsubscribed_at = null
  returning token into v_token;
  return v_token;
end;
$$;
revoke all on function public.newsletter_subscribe(text) from public;
grant execute on function public.newsletter_subscribe(text) to authenticated;

create or replace function public.newsletter_mark_sent()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.newsletter_subscribers set confirmation_sent_at = now() where user_id = auth.uid();
$$;
revoke all on function public.newsletter_mark_sent() from public;
grant execute on function public.newsletter_mark_sent() to authenticated;

-- Link in the confirmation e-mail (works without being signed in). True when confirmed.
create or replace function public.newsletter_confirm(p_token uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ok boolean;
begin
  update public.newsletter_subscribers
     set confirmed_at = coalesce(confirmed_at, now())
   where token = p_token and unsubscribed_at is null
     -- a confirmation link is valid for 30 days
     and (confirmed_at is not null or consent_at > now() - interval '30 days')
  returning true into v_ok;
  return coalesce(v_ok, false);
end;
$$;
revoke all on function public.newsletter_confirm(uuid) from public;
grant execute on function public.newsletter_confirm(uuid) to anon, authenticated;

-- Unsubscribe link in every e-mail (works without being signed in), and the switch in the settings.
create or replace function public.newsletter_unsubscribe(p_token uuid default null)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ok boolean;
begin
  update public.newsletter_subscribers
     set unsubscribed_at = coalesce(unsubscribed_at, now())
   where (p_token is not null and token = p_token)
      or (p_token is null and user_id = auth.uid())
  returning true into v_ok;
  return coalesce(v_ok, false);
end;
$$;
revoke all on function public.newsletter_unsubscribe(uuid) from public;
grant execute on function public.newsletter_unsubscribe(uuid) to anon, authenticated;

-- For the owner's send page: confirmed, not unsubscribed addresses with their unsubscribe token.
create or replace function public.newsletter_recipients()
returns table (email text, token uuid)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.app_admins where user_id = auth.uid()) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  return query
  select s.email, s.token from public.newsletter_subscribers s
  where s.confirmed_at is not null and s.unsubscribed_at is null
  order by s.confirmed_at;
end;
$$;
revoke all on function public.newsletter_recipients() from public;
grant execute on function public.newsletter_recipients() to authenticated;

-- Small log of what was sent (subject, count), as proof and to avoid double sends.
create table if not exists public.newsletter_sends (
  id bigint generated always as identity primary key,
  sent_at timestamptz not null default now(),
  subject text not null,
  recipients int not null,
  sent_by uuid references public.profiles (id) on delete set null
);
alter table public.newsletter_sends enable row level security;
revoke all on public.newsletter_sends from anon, authenticated;
grant all on public.newsletter_sends to service_role;

create or replace function public.newsletter_log_send(p_subject text, p_recipients int)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.app_admins where user_id = auth.uid()) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  insert into public.newsletter_sends (subject, recipients, sent_by) values (left(p_subject, 200), p_recipients, auth.uid());
end;
$$;
revoke all on function public.newsletter_log_send(text, int) from public;
grant execute on function public.newsletter_log_send(text, int) to authenticated;

create or replace function public.newsletter_history()
returns table (sent_at timestamptz, subject text, recipients int)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.app_admins where user_id = auth.uid()) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  return query select n.sent_at, n.subject, n.recipients from public.newsletter_sends n order by n.sent_at desc limit 20;
end;
$$;
revoke all on function public.newsletter_history() from public;
grant execute on function public.newsletter_history() to authenticated;
