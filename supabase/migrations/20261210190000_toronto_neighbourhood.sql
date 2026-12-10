-- Tonight's Toronto question, chosen for a room of Toronto builders: instant opinions, four clear sides.
-- It opens immediately, so it becomes the active Toronto question and starts with an empty room.
-- Safe to run again.
insert into public.questions (id, city_id, prompt, options, opens_at) values
  ('toronto-overrated-neighbourhood', 'toronto', 'What''s Toronto''s most overrated neighbourhood?',
   '[{"id":"liberty-village","label":"Liberty Village"},{"id":"king-west","label":"King West"},{"id":"yorkville","label":"Yorkville"},{"id":"distillery","label":"The Distillery"}]',
   now())
on conflict (id) do update
  set prompt = excluded.prompt, options = excluded.options, opens_at = excluded.opens_at;
