-- Auto-generated public names are now checked against names already in use, the same way chosen
-- usernames are (ignoring case, and treating spaces, _ and - as the same). It tries ten two-digit
-- names, then ten three-digit names, and always returns a name, so a vote can never fail here.
-- Existing guests keep their names. Safe to run again.
create or replace function public.random_pseudonym() returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_name text;
begin
  for i in 1..20 loop
    v_name :=
      (array['Spicy','Salty','Bold','Chill','Loud','Sneaky','Cozy','Stubborn','Sunny','Frosty',
             'Petty','Zesty','Rowdy','Gentle','Dramatic'])[1 + floor(random() * 15)::int]
      || ' ' ||
      (array['Raccoon','Streetcar','Blue Jay','Peameal','Islander','Patio','Bagel','Maple','Raptor',
             'Pigeon','Double-Double','Subway','Ferry','Beaver','Toque'])[1 + floor(random() * 15)::int]
      || ' ' ||
      (case when i <= 10 then 10 + floor(random() * 90)::int else 100 + floor(random() * 900)::int end)::text;
    if not exists (
      select 1 from public.profiles
      where lower(regexp_replace(pseudonym, '[\s_-]+', '_', 'g')) = lower(regexp_replace(v_name, '[\s_-]+', '_', 'g'))
    ) then
      return v_name;
    end if;
  end loop;
  return v_name;
end $$;
