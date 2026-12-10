import { supabase } from './supabase'

export type Option = { id: string; label: string }
export type City = { id: string; name: string; timezone: string }
export type Question = { id: string; city_id: string; prompt: string; options: Option[]; opens_at: string }
export type Tally = Record<string, number>
export type Member = { user_id: string; pseudonym: string; option_id: string }
export type Message = { id: number; question_id: string; user_id: string; body: string; created_at: string }
export type HandleType = 'instagram' | 'linkedin' | 'x'
export type Profile = { pseudonym: string; handle_type: HandleType | null; handle: string | null; share_consent: boolean }
export type Match = { user_id: string; pseudonym: string; handle_type: HandleType | null; handle: string | null }

function fail(error: { message: string } | null): void {
  if (error) throw new Error(error.message)
}

export async function getCities(): Promise<City[]> {
  const { data, error } = await supabase.from('cities').select('id, name, timezone').order('sort')
  fail(error)
  return (data ?? []) as City[]
}

/** Today's open question in every city, keyed by city id. RLS hides future questions. */
export async function getTodaysPrompts(): Promise<Record<string, string>> {
  const { data, error } = await supabase
    .from('questions')
    .select('city_id, prompt, opens_at')
    .order('opens_at', { ascending: false })
  fail(error)
  const prompts: Record<string, string> = {}
  for (const row of (data ?? []) as { city_id: string; prompt: string }[]) {
    if (!(row.city_id in prompts)) prompts[row.city_id] = row.prompt
  }
  return prompts
}

/** A city's latest question whose opens_at has passed. RLS hides future questions. */
export async function getActiveQuestion(cityId: string): Promise<Question | null> {
  const { data, error } = await supabase
    .from('questions')
    .select('id, city_id, prompt, options, opens_at')
    .eq('city_id', cityId)
    .order('opens_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  fail(error)
  return data as Question | null
}

export async function getMyVote(questionId: string): Promise<string | null> {
  const { data, error } = await supabase
    .from('votes')
    .select('option_id')
    .eq('question_id', questionId)
    .maybeSingle()
  fail(error)
  return data?.option_id ?? null
}

export async function castVote(questionId: string, optionId: string): Promise<string> {
  const { data, error } = await supabase.rpc('cast_vote', { p_question_id: questionId, p_option_id: optionId })
  fail(error)
  return data as string
}

export async function getTally(questionId: string): Promise<Tally> {
  const { data, error } = await supabase.rpc('get_tally', { p_question_id: questionId })
  fail(error)
  const tally: Tally = {}
  for (const row of (data ?? []) as { option_id: string; votes: number }[]) tally[row.option_id] = Number(row.votes)
  return tally
}

export async function getRoom(questionId: string): Promise<Member[]> {
  const { data, error } = await supabase.rpc('get_room', { p_question_id: questionId })
  fail(error)
  return (data ?? []) as Member[]
}

export async function getMessages(questionId: string): Promise<Message[]> {
  const { data, error } = await supabase
    .from('messages')
    .select('id, question_id, user_id, body, created_at')
    .eq('question_id', questionId)
    .order('created_at', { ascending: true })
    .limit(200)
  fail(error)
  return (data ?? []) as Message[]
}

export async function postMessage(questionId: string, body: string): Promise<void> {
  const { error } = await supabase.from('messages').insert({ question_id: questionId, body })
  fail(error)
}

export async function getMyProfile(): Promise<Profile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('pseudonym, handle_type, handle, share_consent')
    .maybeSingle()
  fail(error)
  return data as Profile | null
}

export async function saveHandle(type: HandleType, handle: string, consent: boolean): Promise<void> {
  const { error } = await supabase.rpc('save_handle', { p_handle_type: type, p_handle: handle, p_consent: consent })
  fail(error)
}

/** Replace the auto-generated public name. The server enforces format and uniqueness. */
export async function setUsername(name: string): Promise<string> {
  const { data, error } = await supabase.rpc('set_username', { p_name: name })
  if (error && /could not find the function|schema cache/i.test(error.message)) {
    throw new Error("Name changes aren't switched on yet")
  }
  fail(error)
  return data as string
}

export async function tap(questionId: string, toUserId: string): Promise<void> {
  const { error } = await supabase.rpc('tap', { p_question_id: questionId, p_to_user_id: toUserId })
  fail(error)
}

export async function getMyTaps(questionId: string): Promise<string[]> {
  const { data, error } = await supabase.rpc('get_my_taps', { p_question_id: questionId })
  fail(error)
  return ((data ?? []) as { to_user_id: string }[]).map((r) => r.to_user_id)
}

export async function getMatches(questionId: string): Promise<Match[]> {
  const { data, error } = await supabase.rpc('get_matches', { p_question_id: questionId })
  fail(error)
  return (data ?? []) as Match[]
}
