-- Removes everything the init migration created, so it can be run again from scratch.
-- Deletes all app data. Guest accounts in auth.users are kept.
drop table if exists public.connections, public.messages, public.votes, public.profiles,
  public.questions, public.cities cascade;
drop function if exists public.active_question_id(), public.active_question_id(text),
  public.is_active_question(text), public.has_voted(text), public.random_pseudonym(),
  public.cast_vote(text, text), public.get_tally(text), public.get_room(text),
  public.save_handle(text, text, boolean), public.tap(text, uuid),
  public.get_my_taps(text), public.get_matches(text);
