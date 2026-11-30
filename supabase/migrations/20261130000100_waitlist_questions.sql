-- ---------------------------------------------------------------------------
-- Waitlist: two optional questions to check who signs up.
--   ai_use      Which AI do you use day to day? (claude, chatgpt, other, none)
--   current_app Which tracking app do you use right now?
-- join_waitlist() gets two more optional parameters; the old two-parameter
-- version is replaced so calls stay unambiguous.
--
-- Read the answers in the Supabase SQL editor, e.g.:
--   select ai_use, count(*) from public.waitlist group by 1 order by 2 desc;
--   select current_app, count(*) from public.waitlist group by 1 order by 2 desc;
--   select source, ai_use, count(*) from public.waitlist group by 1, 2 order by 3 desc;
-- ---------------------------------------------------------------------------
alter table public.waitlist
  add column if not exists ai_use text check (ai_use is null or ai_use in ('claude', 'chatgpt', 'other', 'none')),
  add column if not exists current_app text check (
    current_app is null or current_app in ('none', 'myfitnesspal', 'yazio', 'fddb', 'macrofactor', 'cronometer', 'fitia', 'other')
  );

drop function if exists public.join_waitlist(text, text);

create function public.join_waitlist(p_email text, p_source text default null, p_ai_use text default null, p_current_app text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_source text := lower(trim(coalesce(p_source, '')));
  v_ai text := lower(trim(coalesce(p_ai_use, '')));
  v_app text := lower(trim(coalesce(p_current_app, '')));
begin
  if v_source !~ '^[a-z0-9_-]{1,40}$' then
    v_source := null;
  end if;
  if v_ai not in ('claude', 'chatgpt', 'other', 'none') then
    v_ai := null;
  end if;
  if v_app not in ('none', 'myfitnesspal', 'yazio', 'fddb', 'macrofactor', 'cronometer', 'fitia', 'other') then
    v_app := null;
  end if;
  insert into public.waitlist (email, source, ai_use, current_app)
  values (lower(trim(p_email)), v_source, v_ai, v_app)
  -- Signing up again only fills in answers, it never reveals that the address was there.
  on conflict (email) do update
    set ai_use = coalesce(excluded.ai_use, public.waitlist.ai_use),
        current_app = coalesce(excluded.current_app, public.waitlist.current_app);
end;
$$;

revoke all on function public.join_waitlist(text, text, text, text) from public;
grant execute on function public.join_waitlist(text, text, text, text) to anon, authenticated, service_role;
