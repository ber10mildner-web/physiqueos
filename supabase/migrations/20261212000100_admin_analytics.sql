-- ---------------------------------------------------------------------------
-- Owner dashboard (visely.de/admin): active users, retention, platforms, features.
--
-- Privacy:
--   * public.activity_days stores only "this account used Visely on this day"
--     (in the app or through Claude). No times, pages, clicks, devices or IPs.
--     Deleted together with the account.
--   * admin_dashboard() only returns sums. It never returns a single account,
--     an e-mail address or any logged content. Only app admins may call it.
-- ---------------------------------------------------------------------------

-- 1. One row per account, day and channel
create table if not exists public.activity_days (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  via text not null check (via in ('app', 'claude')),
  primary key (user_id, day, via)
);
create index if not exists activity_days_day_idx on public.activity_days (day);
alter table public.activity_days enable row level security;
revoke all on public.activity_days from anon, authenticated;
grant all on public.activity_days to service_role;

-- Called by the app when it is opened. At most one row per account and day.
create or replace function public.touch_activity()
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.activity_days (user_id, day, via)
  select auth.uid(), (now() at time zone 'Europe/Berlin')::date, 'app'
  where auth.uid() is not null
  on conflict do nothing;
$$;
revoke all on function public.touch_activity() from public;
grant execute on function public.touch_activity() to authenticated, service_role;

-- 2. Backfill from what people already logged, so the charts don't start empty.
insert into public.activity_days (user_id, day, via)
select distinct t.user_id, (t.ts at time zone 'Europe/Berlin')::date, 'app'
from (
  select user_id, created_at as ts from public.diary_entries
  union all select user_id, created_at from public.weight_entries
  union all select user_id, started_at from public.workouts
  union all select user_id, created_at from public.cardio_sessions
) t
where exists (select 1 from public.profiles p where p.id = t.user_id)
on conflict do nothing;

insert into public.activity_days (user_id, day, via)
select distinct a.user_id, (a.last_used_at at time zone 'Europe/Berlin')::date, 'claude'
from public.api_tokens a
where a.last_used_at is not null and coalesce(to_jsonb(a) ->> 'scope', 'mcp') = 'mcp'
  and exists (select 1 from public.profiles p where p.id = a.user_id)
on conflict do nothing;

-- 3. The whole dashboard in one call (sums only).
create or replace function public.admin_dashboard(p_since date, p_include_admins boolean default false)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_today date := (now() at time zone 'Europe/Berlin')::date;
  v_since_ts timestamptz := p_since::timestamp at time zone 'Europe/Berlin';
  v_result jsonb;
begin
  if not exists (select 1 from public.app_admins where user_id = auth.uid()) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  with _users as (
    select p.id,
           (p.created_at at time zone 'Europe/Berlin')::date as signup,
           coalesce(p.signup_source, 'direkt') as source,
           exists (select 1 from public.api_tokens a where a.user_id = p.id and a.revoked_at is null and coalesce(to_jsonb(a) ->> 'scope', 'mcp') = 'mcp') as claude
    from public.profiles p
    where p_include_admins or not exists (select 1 from public.app_admins x where x.user_id = p.id)
  ),
  _act as (
    select a.user_id, a.day, a.via from public.activity_days a where a.user_id in (select id from _users)
  )
  select jsonb_build_object(
    'today', v_today,
    'since', p_since,
    'totals', jsonb_build_object(
      'users', (select count(*) from _users),
      'new_users', (select count(*) from _users where signup >= p_since),
      'active_today', (select count(distinct user_id) from _act where day = v_today),
      'active_7d', (select count(distinct user_id) from _act where day > v_today - 7),
      'active_30d', (select count(distinct user_id) from _act where day > v_today - 30),
      'active_range', (select count(distinct user_id) from _act where day >= p_since),
      'active_claude_7d', (select count(distinct user_id) from _act where day > v_today - 7 and via = 'claude'),
      'claude_connected', (select count(*) from _users where claude),
      'visits', (select count(*) from public.visits v where v.day >= p_since),
      'waitlist', (select count(*) from public.waitlist w where w.created_at >= v_since_ts)
    ),
    'daily', coalesce((
      select jsonb_agg(jsonb_build_object(
        'day', d.day,
        'active', (select count(distinct a.user_id) from _act a where a.day = d.day),
        'claude', (select count(distinct a.user_id) from _act a where a.day = d.day and a.via = 'claude'),
        'signups', (select count(*) from _users u where u.signup = d.day),
        'visits', (select count(*) from public.visits v where v.day = d.day)
      ) order by d.day)
      from (select generate_series(greatest(p_since, v_today - 89), v_today, interval '1 day')::date as day) d
    ), '[]'::jsonb),
    'cohorts', coalesce((
      select jsonb_agg(c order by c ->> 'week' desc)
      from (
        select jsonb_build_object(
          'week', w.week,
          'size', count(*),
          'weeks', jsonb_build_array(
            case when w.week + 7 <= v_today then round(100.0 * count(*) filter (where exists (select 1 from _act a where a.user_id = w.id and a.day between w.week + 7 and w.week + 13)) / count(*)) end,
            case when w.week + 14 <= v_today then round(100.0 * count(*) filter (where exists (select 1 from _act a where a.user_id = w.id and a.day between w.week + 14 and w.week + 20)) / count(*)) end,
            case when w.week + 21 <= v_today then round(100.0 * count(*) filter (where exists (select 1 from _act a where a.user_id = w.id and a.day between w.week + 21 and w.week + 27)) / count(*)) end,
            case when w.week + 28 <= v_today then round(100.0 * count(*) filter (where exists (select 1 from _act a where a.user_id = w.id and a.day between w.week + 28 and w.week + 34)) / count(*)) end
          )
        ) as c
        from (select u.id, date_trunc('week', u.signup)::date as week from _users u where u.signup > v_today - 63) w
        group by w.week
      ) x
    ), '[]'::jsonb),
    'sources', coalesce((
      select jsonb_agg(s order by (s ->> 'signups')::int desc, (s ->> 'visits')::int desc)
      from (
        select jsonb_build_object(
          'source', k.source,
          'visits', (select count(*) from public.visits v where v.source = k.source and v.day >= p_since),
          'waitlist', (select count(*) from public.waitlist w where coalesce(w.source, 'direkt') = k.source and w.created_at >= v_since_ts),
          'signups', (select count(*) from _users u where u.source = k.source and u.signup >= p_since),
          'active_7d', (select count(*) from _users u where u.source = k.source and u.signup >= p_since
                          and exists (select 1 from _act a where a.user_id = u.id and a.day > v_today - 7)),
          'claude', (select count(*) from _users u where u.source = k.source and u.signup >= p_since and u.claude),
          'eligible_7d', (select count(*) from _users u where u.source = k.source and u.signup >= p_since and u.signup <= v_today - 7),
          'retained_7d', (select count(*) from _users u where u.source = k.source and u.signup >= p_since and u.signup <= v_today - 7
                            and exists (select 1 from _act a where a.user_id = u.id and a.day >= u.signup + 7))
        ) as s
        from (
          select v.source from public.visits v where v.day >= p_since
          union select coalesce(w.source, 'direkt') from public.waitlist w where w.created_at >= v_since_ts
          union select u.source from _users u where u.signup >= p_since
        ) k
      ) y
    ), '[]'::jsonb),
    'campaigns', coalesce((
      select jsonb_agg(jsonb_build_object('source', z.source, 'campaign', z.campaign, 'visits', z.visits, 'signups', z.signups)
                       order by z.signups desc, z.visits desc)
      from (
        select k.source, k.campaign,
          (select count(*) from public.visits v where v.source = k.source and v.campaign = k.campaign and v.day >= p_since) as visits,
          (select count(*) from public.profiles p join _users u on u.id = p.id
             where u.source = k.source and p.signup_campaign = k.campaign and u.signup >= p_since) as signups
        from (
          select v.source, v.campaign from public.visits v where v.day >= p_since and v.campaign is not null
          union select u.source, p.signup_campaign from public.profiles p join _users u on u.id = p.id
            where p.signup_campaign is not null and u.signup >= p_since
        ) k
      ) z
    ), '[]'::jsonb),
    'features', jsonb_build_array(
      (select jsonb_build_object('key', 'food', 'users', count(distinct t.user_id), 'count', count(*))
         from public.diary_entries t join _users u on u.id = t.user_id where t.created_at >= v_since_ts and t.recipe_id is null),
      (select jsonb_build_object('key', 'recipe_log', 'users', count(distinct t.user_id), 'count', count(*))
         from public.diary_entries t join _users u on u.id = t.user_id where t.created_at >= v_since_ts and t.recipe_id is not null),
      (select jsonb_build_object('key', 'recipe_new', 'users', count(distinct t.user_id), 'count', count(*))
         from public.recipes t join _users u on u.id = t.user_id where t.created_at >= v_since_ts),
      (select jsonb_build_object('key', 'claude', 'users', count(distinct t.user_id), 'count', count(*))
         from _act t where t.via = 'claude' and t.day >= p_since),
      (select jsonb_build_object('key', 'workout', 'users', count(distinct t.user_id), 'count', count(*))
         from public.workouts t join _users u on u.id = t.user_id where t.started_at >= v_since_ts),
      (select jsonb_build_object('key', 'cardio', 'users', count(distinct t.user_id), 'count', count(*))
         from public.cardio_sessions t join _users u on u.id = t.user_id where t.created_at >= v_since_ts),
      (select jsonb_build_object('key', 'plan', 'users', count(distinct t.user_id), 'count', count(*))
         from public.planned_sessions t join _users u on u.id = t.user_id where t.created_at >= v_since_ts),
      (select jsonb_build_object('key', 'weight', 'users', count(distinct t.user_id), 'count', count(*))
         from public.weight_entries t join _users u on u.id = t.user_id where t.created_at >= v_since_ts),
      (select jsonb_build_object('key', 'waist', 'users', count(distinct t.user_id), 'count', count(*))
         from public.body_measurements t join _users u on u.id = t.user_id where t.created_at >= v_since_ts),
      (select jsonb_build_object('key', 'photo', 'users', count(distinct t.user_id), 'count', count(*))
         from public.progress_photos t join _users u on u.id = t.user_id where t.created_at >= v_since_ts),
      (select jsonb_build_object('key', 'water', 'users', count(distinct t.user_id), 'count', count(*))
         from public.water_logs t join _users u on u.id = t.user_id where t.created_at >= v_since_ts),
      (select jsonb_build_object('key', 'skin', 'users', count(distinct t.user_id), 'count', count(*))
         from public.skin_logs t join _users u on u.id = t.user_id where t.updated_at >= v_since_ts)
    ),
    'connections', jsonb_build_object(
      'claude', (select count(*) from _users where claude),
      'garmin', (select count(*) from public.garmin_connections g join _users u on u.id = g.user_id),
      'strava', (select count(*) from public.strava_connections s join _users u on u.id = s.user_id),
      'push', (select count(distinct s.user_id) from public.push_subscriptions s join _users u on u.id = s.user_id),
      'weekly_summary', (select count(*) from public.profiles p join _users u on u.id = p.id where p.weekly_summary)
    )
  ) into v_result;
  return v_result;
end;
$$;
revoke all on function public.admin_dashboard(date, boolean) from public;
grant execute on function public.admin_dashboard(date, boolean) to authenticated, service_role;
