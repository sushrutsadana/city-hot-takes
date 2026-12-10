-- Run this once in the Supabase SQL Editor. It is safe to run again.
-- It adds: change-your-pick, change-your-username, and tonight's Toronto question.

-- Let a guest change their pick while the question is still open.
-- Still one vote per guest per question (the primary key enforces it); the pick is updated in place.
create or replace function public.cast_vote(p_question_id text, p_option_id text) returns text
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
  on conflict (question_id, user_id) do update set option_id = excluded.option_id;

  select option_id into v_existing from public.votes
  where question_id = p_question_id and user_id = v_uid;
  return v_existing;
end $$;

-- Let a guest replace their auto-generated public name, Reddit-style.
-- 3 to 20 letters, numbers, underscores or hyphens. Names are unique ignoring case,
-- and "Salty Raptor 40" counts as the same name as "salty_raptor_40", so nobody can imitate another guest.
create or replace function public.set_username(p_name text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_name text := regexp_replace(btrim(coalesce(p_name, '')), '^u/', '');
begin
  if v_uid is null then raise exception 'Not signed in'; end if;
  if v_name !~ '^[A-Za-z0-9_-]{3,20}$' then
    raise exception 'Use 3 to 20 letters, numbers, _ or -';
  end if;
  if exists (
    select 1 from public.profiles
    where user_id <> v_uid
      and lower(regexp_replace(pseudonym, '[\s_-]+', '_', 'g')) = lower(regexp_replace(v_name, '[\s_-]+', '_', 'g'))
  ) then
    raise exception 'That name is taken';
  end if;

  insert into public.profiles (user_id, pseudonym) values (v_uid, v_name)
  on conflict (user_id) do update set pseudonym = excluded.pseudonym;
  return v_name;
end $$;

revoke execute on function public.set_username(text) from public, anon;
grant execute on function public.set_username(text) to authenticated;

-- A more provocative Toronto question for tonight. It opens immediately, so it becomes
-- the active Toronto question and starts with a clean room. Tomorrow's noon question still replaces it.
insert into public.questions (id, city_id, prompt, options, opens_at) values
  ('toronto-most-overrated', 'toronto', 'What''s the most overrated thing in Toronto?',
   '[{"id":"cn-tower","label":"The CN Tower"},{"id":"leafs","label":"The Leafs"},{"id":"brunch","label":"Brunch lineups"},{"id":"patio","label":"Patio season"},{"id":"nothing","label":"Nothing. Toronto is perfect."}]',
   now())
on conflict (id) do update
  set prompt = excluded.prompt, options = excluded.options, opens_at = excluded.opens_at;
