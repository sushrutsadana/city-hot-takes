-- A more provocative Toronto question for tonight. It opens immediately, so it becomes
-- the active Toronto question and starts with a clean room. Tomorrow's noon question still replaces it.
insert into public.questions (id, city_id, prompt, options, opens_at) values
  ('toronto-most-overrated', 'toronto', 'What''s the most overrated thing in Toronto?',
   '[{"id":"cn-tower","label":"The CN Tower"},{"id":"leafs","label":"The Leafs"},{"id":"brunch","label":"Brunch lineups"},{"id":"patio","label":"Patio season"},{"id":"nothing","label":"Nothing. Toronto is perfect."}]',
   now())
on conflict (id) do update
  set prompt = excluded.prompt, options = excluded.options, opens_at = excluded.opens_at;
