import { useCallback, useEffect, useMemo, useState } from 'react'
import { ensureGuest, isConfigured } from './lib/supabase'
import {
  castVote, getActiveQuestion, getCities, getTodaysPrompts, type City, getMatches, getMyProfile, getMyTaps, getMyVote, getTally, tap,
  type Match, type Profile, type Question, type Tally,
} from './lib/api'
import { VoteScreen } from './components/VoteScreen'
import { TallyCard } from './components/TallyCard'
import { Room } from './components/Room'
import { Matches } from './components/Matches'
import { HandleForm } from './components/HandleForm'
import { Invite } from './components/Invite'
import { CityPicker } from './components/CityPicker'

/** The city comes from the first path segment: /toronto, /london, ... */
const citySlug = window.location.pathname.split('/')[1]?.toLowerCase() || null

type State =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'pick'; cities: City[]; prompts: Record<string, string> }
  | { status: 'empty'; city: City }
  | { status: 'ready'; userId: string; city: City; question: Question; myOptionId: string | null }

type Tab = 'room' | 'matches' | 'invite'

export default function App() {
  const [state, setState] = useState<State>({ status: 'loading' })
  const [tally, setTally] = useState<Tally>({})
  const [tab, setTab] = useState<Tab>('room')
  const [profile, setProfile] = useState<Profile | null>(null)
  const [taps, setTaps] = useState<string[]>([])
  const [matches, setMatches] = useState<Match[]>([])
  const [seenMatches, setSeenMatches] = useState(0)
  // A tap waiting on the "add a handle?" prompt.
  const [pendingTap, setPendingTap] = useState<string | null>(null)
  const [handlePromptDismissed, setHandlePromptDismissed] = useState(false)

  useEffect(() => {
    if (!isConfigured) {
      setState({ status: 'error', message: 'Supabase is not configured yet.' })
      return
    }
    let cancelled = false
    ;(async () => {
      try {
        const userId = await ensureGuest()
        const cities = await getCities()
        const city = cities.find((c) => c.id === citySlug)
        if (!city) {
          const prompts = await getTodaysPrompts()
          if (!cancelled) setState({ status: 'pick', cities, prompts })
          return
        }
        document.title = `${city.name} Hot Takes`
        const question = await getActiveQuestion(city.id)
        if (cancelled) return
        if (!question) return setState({ status: 'empty', city })
        const myOptionId = await getMyVote(question.id)
        if (cancelled) return
        setState({ status: 'ready', userId, city, question, myOptionId })
      } catch (e) {
        if (!cancelled) setState({ status: 'error', message: e instanceof Error ? e.message : 'Something went wrong' })
      }
    })()
    return () => { cancelled = true }
  }, [])

  const questionId = state.status === 'ready' ? state.question.id : null
  const voted = state.status === 'ready' && state.myOptionId !== null

  const refreshTally = useCallback(async () => {
    if (!questionId) return
    try { setTally(await getTally(questionId)) } catch { /* keep the last tally */ }
  }, [questionId])

  // Matches are polled, not pushed: a one-way tap produces no signal for the other person.
  const refreshPrivate = useCallback(async () => {
    if (!questionId) return
    try {
      const [myTaps, myMatches] = await Promise.all([getMyTaps(questionId), getMatches(questionId)])
      setTaps(myTaps)
      setMatches(myMatches)
    } catch { /* keep the last state */ }
  }, [questionId])

  const refreshProfile = useCallback(async () => {
    try { setProfile(await getMyProfile()) } catch { /* keep the last profile */ }
  }, [])

  useEffect(() => {
    if (!voted) return
    refreshTally()
    refreshPrivate()
    refreshProfile()
    const tallyTimer = setInterval(refreshTally, 8000)
    const privateTimer = setInterval(refreshPrivate, 5000)
    return () => { clearInterval(tallyTimer); clearInterval(privateTimer) }
  }, [voted, refreshTally, refreshPrivate, refreshProfile])

  useEffect(() => {
    if (tab === 'matches') setSeenMatches(matches.length)
  }, [tab, matches.length])

  const tappedSet = useMemo(() => new Set(taps), [taps])
  const matchedSet = useMemo(() => new Set(matches.map((m) => m.user_id)), [matches])
  const newMatches = Math.max(0, matches.length - seenMatches)

  async function handleVote(optionId: string) {
    if (state.status !== 'ready') return
    const recorded = await castVote(state.question.id, optionId)
    setState({ ...state, myOptionId: recorded })
  }

  async function sendTap(toUserId: string) {
    if (!questionId) return
    await tap(questionId, toUserId)
    setTaps((current) => (current.includes(toUserId) ? current : [...current, toUserId]))
    refreshPrivate()
  }

  async function handleTap(toUserId: string) {
    // First tap without a handle: offer to add one, so a mutual match has something to reveal.
    if (!profile?.handle && !handlePromptDismissed) {
      setPendingTap(toUserId)
      return
    }
    await sendTap(toUserId)
  }

  async function resolvePendingTap() {
    const target = pendingTap
    setPendingTap(null)
    setHandlePromptDismissed(true)
    await refreshProfile()
    if (target) await sendTap(target).catch(() => {})
  }

  return (
    <main className="shell">
      <header className="brand">
        <a className="brand-mark" href="/" aria-label="All cities">HOT</a>
        <h1>
          {state.status === 'ready' || state.status === 'empty' ? `${state.city.name} Hot Takes` : 'City Hot Takes'}
        </h1>
        {(state.status === 'ready' || state.status === 'empty') ? (
          <a className="brand-note" href="/">Switch city</a>
        ) : (
          <span className="brand-note">New question daily at noon</span>
        )}
      </header>

      {state.status === 'loading' && <p className="lede">Loading today's question…</p>}
      {state.status === 'error' && <p className="error" role="alert">{state.message}</p>}
      {state.status === 'pick' && <CityPicker cities={state.cities} prompts={state.prompts} />}
      {state.status === 'empty' && <p className="lede">No question is open in {state.city.name} yet. Check back at noon.</p>}

      {state.status === 'ready' && state.myOptionId === null && (
        <>
          <p className="lede">One {state.city.name} debate a day, new at noon. Vote, defend your pick, meet who disagrees.</p>
          <VoteScreen question={state.question} onVote={handleVote} />
          <ol className="how">
            <li><b>Vote</b> on today's question.</li>
            <li><b>Defend your pick</b> in one sentence, live, with everyone else who voted.</li>
            <li><b>Be in touch.</b> Tap someone privately. Handles are swapped only if they tap you back.</li>
          </ol>
        </>
      )}

      {state.status === 'ready' && state.myOptionId !== null && (
        <>
          <nav className="tabs">
            <button className={tab === 'room' ? 'tab on' : 'tab'} onClick={() => setTab('room')}>Debate</button>
            <button className={tab === 'matches' ? 'tab on' : 'tab'} onClick={() => setTab('matches')}>
              Matches{matches.length > 0 && ` (${matches.length})`}
              {newMatches > 0 && tab !== 'matches' && <span className="pip" aria-label="new match" />}
            </button>
            <button className={tab === 'invite' ? 'tab on' : 'tab'} onClick={() => setTab('invite')}>Invite</button>
          </nav>

          {/* The room stays mounted so the Realtime subscription survives tab switches. */}
          <div className={tab === 'room' ? 'pane' : 'pane hidden'}>
            <TallyCard question={state.question} tally={tally} myOptionId={state.myOptionId} />
            <p className="you-are">You're <b>{profile?.pseudonym ?? '…'}</b> in this room.</p>
            <Room
              question={state.question}
              userId={state.userId}
              tapped={tappedSet}
              matched={matchedSet}
              onTap={handleTap}
            />
          </div>
          {tab === 'matches' && (
            <Matches matches={matches} profile={profile} tapsSent={taps.length} onProfileSaved={refreshProfile} />
          )}
          {tab === 'invite' && <Invite city={state.city} />}
        </>
      )}

      {pendingTap && (
        <div className="sheet-backdrop" onClick={() => setPendingTap(null)}>
          <div className="sheet" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <p className="eyebrow">Before you tap</p>
            <h2 className="prompt small">Add a handle to share if they tap back?</h2>
            <p className="lede">Your tap stays private. They aren't notified and never see who tapped.</p>
            <HandleForm profile={profile} onSaved={resolvePendingTap} onSkip={resolvePendingTap} />
          </div>
        </div>
      )}
    </main>
  )
}
