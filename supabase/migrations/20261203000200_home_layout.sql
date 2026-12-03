-- Start page layout chosen by the user: card order and hidden cards.
-- null = Visely's default for the kind of sport. Shape: {"order": ["summary", ...], "hidden": ["gaps", ...]}
alter table public.profiles
  add column if not exists home_layout jsonb
    check (home_layout is null or (jsonb_typeof(home_layout) = 'object' and octet_length(home_layout::text) <= 2000));
