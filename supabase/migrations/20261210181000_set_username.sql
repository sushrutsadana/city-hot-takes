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
