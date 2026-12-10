-- City Hot Takes: schema, row-level security, server functions and seed data.
-- One debate a day per city, dropping at noon local time. One room per question.
-- Guests sign in anonymously, so every caller has the `authenticated` role.

-- ---------------------------------------------------------------- tables

create table public.cities (
  id        text primary key,          -- URL slug, e.g. 'toronto'
  name      text not null,
  timezone  text not null,             -- IANA name; questions drop at noon here
  sort      int  not null default 0
);

create table public.questions (
  id        text primary key,
  city_id   text not null references public.cities (id) on delete cascade,
  prompt    text not null,
  options   jsonb not null,            -- [{ "id": "line-1", "label": "Line 1" }, ...]
  opens_at  timestamptz not null
);
create index questions_city_opens_idx on public.questions (city_id, opens_at desc);

create table public.profiles (
  user_id       uuid primary key references auth.users (id) on delete cascade,
  pseudonym     text not null,
  handle_type   text check (handle_type in ('instagram', 'linkedin', 'x')),
  handle        text check (char_length(handle) between 1 and 60),
  share_consent boolean not null default false,
  created_at    timestamptz not null default now(),
  check ((handle is null) = (handle_type is null))
);

create table public.votes (
  question_id text not null references public.questions (id) on delete cascade,
  user_id     uuid not null references auth.users (id) on delete cascade,
  option_id   text not null,
  created_at  timestamptz not null default now(),
  primary key (question_id, user_id)
);

create table public.messages (
  id          bigint generated always as identity primary key,
  question_id text not null references public.questions (id) on delete cascade,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  body        text not null check (char_length(btrim(body)) between 1 and 280),
  created_at  timestamptz not null default now()
);
create index messages_question_created_idx on public.messages (question_id, created_at);

create table public.connections (
  question_id  text not null references public.questions (id) on delete cascade,
  from_user_id uuid not null references auth.users (id) on delete cascade,
  to_user_id   uuid not null references auth.users (id) on delete cascade,
  created_at   timestamptz not null default now(),
  primary key (question_id, from_user_id, to_user_id),
  check (from_user_id <> to_user_id)
);
create index connections_from_created_idx on public.connections (from_user_id, created_at);

-- ---------------------------------------------------------------- helpers

-- A city's latest question whose opens_at has passed. A new one "drops" simply
-- because its seeded opens_at (noon in the city's timezone) is now in the past.
create function public.active_question_id(p_city_id text) returns text
language sql stable security definer set search_path = '' as $$
  select id from public.questions
  where city_id = p_city_id and opens_at <= now()
  order by opens_at desc
  limit 1
$$;

-- True if this question is the one currently open in its city.
create function public.is_active_question(p_question_id text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.questions q
    where q.id = p_question_id and q.id = public.active_question_id(q.city_id)
  )
$$;

create function public.has_voted(p_question_id text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.votes
    where question_id = p_question_id and user_id = (select auth.uid())
  )
$$;

create function public.random_pseudonym() returns text
language sql volatile set search_path = '' as $$
  select
    (array['Spicy','Salty','Bold','Chill','Loud','Sneaky','Cozy','Stubborn','Sunny','Frosty',
           'Petty','Zesty','Rowdy','Gentle','Dramatic'])[1 + floor(random() * 15)::int]
    || ' ' ||
    (array['Raccoon','Streetcar','Blue Jay','Peameal','Islander','Patio','Bagel','Maple','Raptor',
           'Pigeon','Double-Double','Subway','Ferry','Beaver','Toque'])[1 + floor(random() * 15)::int]
    || ' ' || (10 + floor(random() * 90)::int)::text
$$;

-- ---------------------------------------------------------------- row-level security

alter table public.cities      enable row level security;
alter table public.questions   enable row level security;
alter table public.profiles    enable row level security;
alter table public.votes       enable row level security;
alter table public.messages    enable row level security;
alter table public.connections enable row level security;

revoke all on public.cities, public.questions, public.profiles, public.votes, public.messages, public.connections
  from anon, authenticated;

-- cities: public list.
grant select on public.cities to authenticated;
create policy "read cities" on public.cities for select to authenticated using (true);

-- questions: read opened questions only. Future questions stay hidden.
grant select on public.questions to authenticated;
create policy "read opened questions" on public.questions
  for select to authenticated using (opens_at <= now());

-- profiles: you can read your own row only. Writes go through save_handle().
grant select on public.profiles to authenticated;
create policy "read own profile" on public.profiles
  for select to authenticated using (user_id = (select auth.uid()));

-- votes: you can read your own vote only. Writes go through cast_vote().
-- Tallies and badges come from get_tally() / get_room(), never raw rows.
grant select on public.votes to authenticated;
create policy "read own vote" on public.votes
  for select to authenticated using (user_id = (select auth.uid()));

-- messages: voters only, in the active room, as yourself.
grant select on public.messages to authenticated;
grant insert (question_id, body) on public.messages to authenticated;
create policy "voters read room messages" on public.messages
  for select to authenticated using (public.has_voted(question_id));
create policy "voters post as themselves" on public.messages
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and public.is_active_question(question_id)
    and public.has_voted(question_id)
  );

-- connections: no client policies at all. Taps are written by tap() and are
-- only ever read back as your own outgoing taps or as mutual matches.

-- Realtime: messages only, so taps and handles can never leak through a subscription.
alter publication supabase_realtime add table public.messages;

-- ---------------------------------------------------------------- server functions

create function public.cast_vote(p_question_id text, p_option_id text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_existing text;
begin
  if v_uid is null then raise exception 'Not signed in'; end if;
  if not public.is_active_question(p_question_id) then
    raise exception 'That question is not open';
  end if;
  if not exists (
    select 1 from public.questions q, jsonb_array_elements(q.options) o
    where q.id = p_question_id and o->>'id' = p_option_id
  ) then
    raise exception 'That is not one of the choices';
  end if;

  insert into public.profiles (user_id, pseudonym)
  values (v_uid, public.random_pseudonym())
  on conflict (user_id) do nothing;

  insert into public.votes (question_id, user_id, option_id)
  values (p_question_id, v_uid, p_option_id)
  on conflict (question_id, user_id) do nothing;

  -- One vote per guest per question: return whatever is on record.
  select option_id into v_existing from public.votes
  where question_id = p_question_id and user_id = v_uid;
  return v_existing;
end $$;

create function public.get_tally(p_question_id text)
returns table (option_id text, votes bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.has_voted(p_question_id) then raise exception 'Vote first to see the tally'; end if;
  return query
    select v.option_id, count(*) from public.votes v
    where v.question_id = p_question_id group by v.option_id;
end $$;

-- Room roster: pseudonym and vote badge only. Never handles.
create function public.get_room(p_question_id text)
returns table (user_id uuid, pseudonym text, option_id text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.has_voted(p_question_id) then raise exception 'Vote first to join the room'; end if;
  return query
    select v.user_id, p.pseudonym, v.option_id
    from public.votes v join public.profiles p on p.user_id = v.user_id
    where v.question_id = p_question_id;
end $$;

create function public.save_handle(p_handle_type text, p_handle text, p_consent boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_handle text := nullif(btrim(ltrim(btrim(coalesce(p_handle, '')), '@')), '');
begin
  if v_uid is null then raise exception 'Not signed in'; end if;
  if v_handle is null then
    update public.profiles set handle = null, handle_type = null, share_consent = false
    where user_id = v_uid;
    return;
  end if;
  if p_handle_type not in ('instagram', 'linkedin', 'x') then raise exception 'Pick Instagram, LinkedIn or X'; end if;
  if char_length(v_handle) > 60 then raise exception 'Handle is too long'; end if;
  if not coalesce(p_consent, false) then
    raise exception 'Agree to share your handle on a mutual match to save it';
  end if;
  insert into public.profiles (user_id, pseudonym, handle_type, handle, share_consent)
  values (v_uid, public.random_pseudonym(), p_handle_type, v_handle, true)
  on conflict (user_id) do update
    set handle_type = excluded.handle_type, handle = excluded.handle, share_consent = true;
end $$;

-- "Be in touch". Private and one-way until the other person taps back.
create function public.tap(p_question_id text, p_to_user_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_today_count int;
  v_tz text;
begin
  if v_uid is null then raise exception 'Not signed in'; end if;
  if p_to_user_id = v_uid then raise exception 'You cannot tap yourself'; end if;
  if not public.is_active_question(p_question_id) then
    raise exception 'That debate is closed';
  end if;
  if not public.has_voted(p_question_id) then raise exception 'Vote first to join the room'; end if;
  if not exists (
    select 1 from public.votes where question_id = p_question_id and user_id = p_to_user_id
  ) then
    raise exception 'That guest is not in this room';
  end if;
  if exists (
    select 1 from public.connections
    where question_id = p_question_id and from_user_id = v_uid and to_user_id = p_to_user_id
  ) then
    return; -- already tapped; nothing to do
  end if;

  -- 10 taps per person per local day, in the timezone of the city being debated.
  select c.timezone into v_tz
  from public.questions q join public.cities c on c.id = q.city_id
  where q.id = p_question_id;

  select count(*) into v_today_count from public.connections
  where from_user_id = v_uid
    and (created_at at time zone v_tz)::date = (now() at time zone v_tz)::date;
  if v_today_count >= 10 then raise exception 'You have used all 10 taps for today'; end if;

  insert into public.connections (question_id, from_user_id, to_user_id)
  values (p_question_id, v_uid, p_to_user_id)
  on conflict do nothing;
end $$;

-- Your own outgoing taps, so the UI can show who you already tapped.
create function public.get_my_taps(p_question_id text) returns table (to_user_id uuid)
language sql stable security definer set search_path = '' as $$
  select c.to_user_id from public.connections c
  where c.question_id = p_question_id and c.from_user_id = (select auth.uid())
$$;

-- Mutual matches only. The other person's handle appears only if they consented.
create function public.get_matches(p_question_id text)
returns table (user_id uuid, pseudonym text, handle_type text, handle text)
language sql stable security definer set search_path = '' as $$
  select p.user_id, p.pseudonym,
         case when p.share_consent then p.handle_type end,
         case when p.share_consent then p.handle end
  from public.connections mine
  join public.connections theirs
    on theirs.question_id = mine.question_id
   and theirs.from_user_id = mine.to_user_id
   and theirs.to_user_id = mine.from_user_id
  join public.profiles p on p.user_id = mine.to_user_id
  where mine.question_id = p_question_id and mine.from_user_id = (select auth.uid())
$$;

revoke execute on all functions in schema public from public, anon;
grant execute on function
  public.active_question_id(text), public.is_active_question(text), public.has_voted(text), public.cast_vote(text, text),
  public.get_tally(text), public.get_room(text), public.save_handle(text, text, boolean),
  public.tap(text, uuid), public.get_my_taps(text), public.get_matches(text)
  to authenticated;

-- ---------------------------------------------------------------- seed

insert into public.cities (id, name, timezone, sort) values
  ('toronto',       'Toronto',       'America/Toronto',     1),
  ('montreal',      'Montreal',      'America/Toronto',     2),
  ('vancouver',     'Vancouver',     'America/Vancouver',   3),
  ('new-york',      'New York',      'America/New_York',    4),
  ('san-francisco', 'San Francisco', 'America/Los_Angeles', 5),
  ('london',        'London',        'Europe/London',       6);

-- Each question opens at noon local time. Today's are already open.
insert into public.questions (id, city_id, prompt, options, opens_at) values
  -- Toronto
  ('toronto-ttc-worst-line', 'toronto', 'What''s the worst TTC line?',
   '[{"id":"line-1","label":"Line 1"},{"id":"line-2","label":"Line 2"},{"id":"line-4","label":"Line 4"},{"id":"line-5","label":"Line 5"},{"id":"line-6","label":"Line 6"}]',
   timestamptz '2026-12-10 12:00 America/Toronto'),
  ('toronto-best-shawarma', 'toronto', 'Who makes the best shawarma in Toronto?',
   '[{"id":"ghadir","label":"Ghadir"},{"id":"sumaq","label":"Sumaq"},{"id":"shawarma-empire","label":"Shawarma Empire"},{"id":"not-listed","label":"My spot isn''t listed"}]',
   timestamptz '2026-12-11 12:00 America/Toronto'),
  ('toronto-first-day', 'toronto', 'Where are you taking a friend on their first day in Toronto?',
   '[{"id":"kensington","label":"Kensington Market"},{"id":"islands","label":"Toronto Islands"},{"id":"distillery","label":"The Distillery District"},{"id":"st-lawrence","label":"St. Lawrence Market"}]',
   timestamptz '2026-12-12 12:00 America/Toronto'),
  ('toronto-summer-plan', 'toronto', 'Which Toronto summer plan wins?',
   '[{"id":"bellwoods","label":"Trinity Bellwoods picnic"},{"id":"island-beach","label":"Island beach day"},{"id":"jays","label":"Jays game"},{"id":"patio","label":"Patio night"}]',
   timestamptz '2026-12-13 12:00 America/Toronto'),
  -- Montreal
  ('montreal-bagel', 'montreal', 'Which Montreal bagel wins?',
   '[{"id":"st-viateur","label":"St-Viateur"},{"id":"fairmount","label":"Fairmount"},{"id":"not-listed","label":"My spot isn''t listed"}]',
   timestamptz '2026-12-10 12:00 America/Toronto'),
  ('montreal-smoked-meat', 'montreal', 'Where''s the best smoked meat in Montreal?',
   '[{"id":"schwartzs","label":"Schwartz''s"},{"id":"lesters","label":"Lester''s"},{"id":"snowdon","label":"Snowdon Deli"},{"id":"not-listed","label":"My spot isn''t listed"}]',
   timestamptz '2026-12-11 12:00 America/Toronto'),
  -- Vancouver
  ('vancouver-best-beach', 'vancouver', 'What''s the best beach in Vancouver?',
   '[{"id":"kits","label":"Kitsilano"},{"id":"english-bay","label":"English Bay"},{"id":"spanish-banks","label":"Spanish Banks"},{"id":"wreck","label":"Wreck Beach"}]',
   timestamptz '2026-12-10 12:00 America/Vancouver'),
  ('vancouver-weekend-escape', 'vancouver', 'Best weekend escape from Vancouver?',
   '[{"id":"whistler","label":"Whistler"},{"id":"tofino","label":"Tofino"},{"id":"squamish","label":"Squamish"},{"id":"victoria","label":"Victoria"}]',
   timestamptz '2026-12-11 12:00 America/Vancouver'),
  -- New York
  ('new-york-worst-subway', 'new-york', 'What''s the worst subway line in New York?',
   '[{"id":"a","label":"A"},{"id":"f","label":"F"},{"id":"g","label":"G"},{"id":"l","label":"L"},{"id":"7","label":"7"}]',
   timestamptz '2026-12-10 12:00 America/New_York'),
  ('new-york-pizza', 'new-york', 'Which New York slice wins?',
   '[{"id":"classic","label":"Classic plain slice"},{"id":"grandma","label":"Grandma"},{"id":"sicilian","label":"Sicilian"},{"id":"vodka","label":"Vodka slice"}]',
   timestamptz '2026-12-11 12:00 America/New_York'),
  -- San Francisco
  ('san-francisco-best-view', 'san-francisco', 'What''s the best view in San Francisco?',
   '[{"id":"twin-peaks","label":"Twin Peaks"},{"id":"dolores","label":"Dolores Park"},{"id":"lands-end","label":"Lands End"},{"id":"coit","label":"Coit Tower"}]',
   timestamptz '2026-12-10 12:00 America/Los_Angeles'),
  ('san-francisco-getting-around', 'san-francisco', 'Best way to get across San Francisco?',
   '[{"id":"muni","label":"Muni"},{"id":"bart","label":"BART"},{"id":"bike","label":"Bike"},{"id":"robotaxi","label":"Robotaxi"}]',
   timestamptz '2026-12-11 12:00 America/Los_Angeles'),
  -- London
  ('london-worst-tube', 'london', 'What''s the worst Tube line?',
   '[{"id":"central","label":"Central"},{"id":"northern","label":"Northern"},{"id":"district","label":"District"},{"id":"jubilee","label":"Jubilee"},{"id":"piccadilly","label":"Piccadilly"}]',
   timestamptz '2026-12-10 12:00 Europe/London'),
  ('london-best-market', 'london', 'What''s the best market in London?',
   '[{"id":"borough","label":"Borough"},{"id":"camden","label":"Camden"},{"id":"columbia-road","label":"Columbia Road"},{"id":"broadway","label":"Broadway Market"}]',
   timestamptz '2026-12-11 12:00 Europe/London');
