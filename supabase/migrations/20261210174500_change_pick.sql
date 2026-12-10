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
