import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const isConfigured = Boolean(url && anonKey)

export const supabase = createClient(url ?? 'http://localhost', anonKey ?? 'missing', {
  auth: { persistSession: true, autoRefreshToken: true },
})

let guest: Promise<string> | null = null

/**
 * Reuse the stored guest session, or create a new anonymous one.
 * The promise is shared, so two callers can never race into two different guest accounts.
 */
export function ensureGuest(): Promise<string> {
  guest ??= (async () => {
    const { data } = await supabase.auth.getSession()
    if (data.session) return data.session.user.id
    const { data: signIn, error } = await supabase.auth.signInAnonymously()
    if (error || !signIn.user) throw error ?? new Error('Anonymous sign-in failed')
    return signIn.user.id
  })().catch((e) => { guest = null; throw e })
  return guest
}
