-- ---------------------------------------------------------------------------
-- Where new people come from (Pinterest, Instagram, TikTok, ...).
--
-- Cookie-free and anonymous:
--   * Links in posts carry ?utm_source=pinterest&utm_campaign=pin-03. When
--     someone lands on visely.de from such a link (or from another website),
--     the server counts one visit: day, source, campaign, page. No IP address,
--     no device data, nothing stored on the visitor's phone.
--   * The source travels on in the address (?src=…&cmp=…) to the sign-up
--     form and the waitlist form, and is saved with the new account
--     (profiles.signup_source / signup_campaign) or waitlist entry.
--   * traffic_report() sums visits, waitlist entries and sign-ups per source
--     and campaign. Only app admins may call it (Settings → Herkunft).
--
-- The oldest account becomes the first admin. Add more by hand:
--   insert into public.app_admins (user_id) select id from auth.users where email = '…';  (id = profiles.id)
-- ---------------------------------------------------------------------------

-- 1. App admins (owner-only views)
create table if not exists public.app_admins (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.app_admins enable row level security;
revoke all on public.app_admins from anon, authenticated;
grant all on public.app_admins to service_role;

insert into public.app_admins (user_id)
select id from public.profiles order by created_at limit 1
on conflict do nothing;

create or replace function public.is_app_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.app_admins where user_id = auth.uid());
$$;
revoke all on function public.is_app_admin() from public;
grant execute on function public.is_app_admin() to authenticated, service_role;

-- 2. Anonymous landing counter
create table if not exists public.visits (
  id bigint generated always as identity primary key,
  day date not null default (now() at time zone 'Europe/Berlin')::date,
  source text not null check (source ~ '^[a-z0-9_-]{1,40}$'),
  campaign text check (campaign is null or campaign ~ '^[a-z0-9_-]{1,60}$'),
  landing text not null check (landing in ('app', 'login', 'warteliste'))
);
create index if not exists visits_day_idx on public.visits (day);
alter table public.visits enable row level security;
revoke all on public.visits from anon, authenticated;
grant all on public.visits to service_role;

create or replace function public.log_visit(p_source text, p_campaign text default null, p_landing text default 'app')
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_source text := lower(trim(coalesce(p_source, '')));
  v_campaign text := lower(trim(coalesce(p_campaign, '')));
begin
  if v_source !~ '^[a-z0-9_-]{1,40}$' or p_landing not in ('app', 'login', 'warteliste') then
    return;
  end if;
  if v_campaign !~ '^[a-z0-9_-]{1,60}$' then
    v_campaign := null;
  end if;
  insert into public.visits (source, campaign, landing) values (v_source, v_campaign, p_landing);
end;
$$;
revoke all on function public.log_visit(text, text, text) from public;
grant execute on function public.log_visit(text, text, text) to anon, authenticated, service_role;

-- 3. Source of new accounts
alter table public.profiles
  add column if not exists signup_source text check (signup_source is null or signup_source ~ '^[a-z0-9_-]{1,40}$'),
  add column if not exists signup_campaign text check (signup_campaign is null or signup_campaign ~ '^[a-z0-9_-]{1,60}$');

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_src text := lower(trim(coalesce(new.raw_user_meta_data ->> 'src', '')));
  v_cmp text := lower(trim(coalesce(new.raw_user_meta_data ->> 'cmp', '')));
begin
  insert into public.profiles (id, locale, signup_source, signup_campaign)
  values (
    new.id,
    case when new.raw_user_meta_data ->> 'locale' in ('de', 'en')
      then new.raw_user_meta_data ->> 'locale' else 'de' end,
    case when v_src ~ '^[a-z0-9_-]{1,40}$' then v_src end,
    case when v_cmp ~ '^[a-z0-9_-]{1,60}$' then v_cmp end
  );
  return new;
end;
$$;

-- 4. Campaign on the waitlist
alter table public.waitlist
  add column if not exists campaign text check (campaign is null or campaign ~ '^[a-z0-9_-]{1,60}$');

drop function if exists public.join_waitlist(text, text, text, text);
drop function if exists public.join_waitlist(text, text, text, text, text);

create function public.join_waitlist(
  p_email text,
  p_source text default null,
  p_ai_use text default null,
  p_current_app text default null,
  p_campaign text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_source text := lower(trim(coalesce(p_source, '')));
  v_campaign text := lower(trim(coalesce(p_campaign, '')));
  v_ai text := lower(trim(coalesce(p_ai_use, '')));
  v_app text := lower(trim(coalesce(p_current_app, '')));
begin
  if v_source !~ '^[a-z0-9_-]{1,40}$' then
    v_source := null;
  end if;
  if v_campaign !~ '^[a-z0-9_-]{1,60}$' then
    v_campaign := null;
  end if;
  if v_ai not in ('claude', 'chatgpt', 'other', 'none') then
    v_ai := null;
  end if;
  if v_app not in ('none', 'myfitnesspal', 'yazio', 'fddb', 'macrofactor', 'cronometer', 'fitia', 'other') then
    v_app := null;
  end if;
  insert into public.waitlist (email, source, campaign, ai_use, current_app)
  values (lower(trim(p_email)), v_source, v_campaign, v_ai, v_app)
  -- Signing up again only fills in answers, it never reveals that the address was there.
  on conflict (email) do update
    set ai_use = coalesce(excluded.ai_use, public.waitlist.ai_use),
        current_app = coalesce(excluded.current_app, public.waitlist.current_app);
end;
$$;
revoke all on function public.join_waitlist(text, text, text, text, text) from public;
grant execute on function public.join_waitlist(text, text, text, text, text) to anon, authenticated, service_role;

-- 5. Report for admins: visits, waitlist entries and sign-ups per source and campaign since a day.
create or replace function public.traffic_report(p_since date)
returns table (source text, campaign text, visits bigint, waitlist bigint, signups bigint)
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
  with since as (select (p_since::timestamp at time zone 'Europe/Berlin') as ts),
  t as (
    select v.source, v.campaign, 1 as vi, 0 as wl, 0 as su from public.visits v where v.day >= p_since
    union all
    select coalesce(w.source, 'direkt'), w.campaign, 0, 1, 0 from public.waitlist w, since where w.created_at >= since.ts
    union all
    select coalesce(p.signup_source, 'direkt'), p.signup_campaign, 0, 0, 1 from public.profiles p, since where p.created_at >= since.ts
  )
  select r.source, r.campaign, sum(r.vi)::bigint, sum(r.wl)::bigint, sum(r.su)::bigint
  from t r
  group by r.source, r.campaign
  order by sum(r.su) desc, sum(r.wl) desc, sum(r.vi) desc;
end;
$$;
revoke all on function public.traffic_report(date) from public;
grant execute on function public.traffic_report(date) to authenticated, service_role;
