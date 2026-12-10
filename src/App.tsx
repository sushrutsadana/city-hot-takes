import { QRCodeSVG } from 'qrcode.react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { ensureGuest, isConfigured } from './lib/supabase'
import {
  castVote, getActiveQuestion, getCities, type City, getMatches, getMyProfile, getMyTaps, getMyVote, getTally, tap,
  type Match, type Profile, type Question, type Tally,
} from './lib/api'
import { chooseCity, lookupGeo } from './lib/geo'
import { uname } from './lib/username'
import { flavorFor, flavorStyle } from './lib/flavor'
import { VoteScreen } from './components/VoteScreen'
import { TallyCard } from './components/TallyCard'
import { Room } from './components/Room'
import { MatchBanners, MatchMoment } from './components/MatchBanners'
import { HandleForm } from './components/HandleForm'
import { NameForm } from './components/NameForm'
import { Invite } from './components/Invite'
import { CitySwitcher } from './components/CitySwitcher'
import { HowItWorks } from './components/HowItWorks'
import { InstallButton } from './components/InstallButton'

/** An explicit city in the path (/toronto, /london, ...) always wins. */
const citySlug = window.location.pathname.split('/')[1]?.toLowerCase() || null

const CELEBRATED = 'hot-takes-celebrated-matches'

type State =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'empty'; city: City }
  | { status: 'ready'; userId: string; city: City; question: Question; myOptionId: string | null }

type Sheet = 'share' | 'handle' | 'pick' | 'name' | 'how' | null

export default function App() {
  const [state, setState] = useState<State>({ status: 'loading' })
  const [cities, setCities] = useState<City[]>([])
  const [tally, setTally] = useState<Tally>({})
  const [profile, setProfile] = useState<Profile | null>(null)
  const [taps, setTaps] = useState<string[]>([])
  const [matches, setMatches] = useState<Match[]>([])
  const [moment, setMoment] = useState<Match | null>(null)
  const [sheet, setSheet] = useState<Sheet>(null)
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
        // Geo only matters when the URL names no city; it never touches Supabase, so it can overlap sign-in.
        // Every table read needs the `authenticated` role, so nothing queries Supabase until sign-in is done.
        const [userId, geo] = await Promise.all([ensureGuest(), citySlug ? Promise.resolve(null) : lookupGeo()])
        const allCities = await getCities()
        if (cancelled) return
        setCities(allCities)
        if (allCities.length === 0) throw new Error('No cities yet')

        const fromPath = allCities.find((c) => c.id === citySlug)
        const city = fromPath ?? chooseCity(allCities, geo)
        if (!fromPath) window.history.replaceState(null, '', `/${city.id}`)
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
      // Celebrate each mutual match once per device, even if it happened while the page was closed.
      const seen: string[] = JSON.parse(localStorage.getItem(CELEBRATED) ?? '[]')
      const fresh = myMatches.find((m) => !seen.includes(`${questionId}:${m.user_id}`))
      if (fresh) {
        localStorage.setItem(CELEBRATED, JSON.stringify([...seen, `${questionId}:${fresh.user_id}`]))
        setMoment(fresh)
      }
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

  const tappedSet = useMemo(() => new Set(taps), [taps])
  const matchedSet = useMemo(() => new Set(matches.map((m) => m.user_id)), [matches])
  const city = state.status === 'ready' || state.status === 'empty' ? state.city : null

  async function handleVote(optionId: string) {
    if (state.status !== 'ready') return
    const recorded = await castVote(state.question.id, optionId)
    if (recorded !== optionId) throw new Error('Votes are locked for now')
    setState({ ...state, myOptionId: recorded })
  }

  async function changePick(optionId: string) {
    await handleVote(optionId)
    setSheet(null)
    refreshTally()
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
    <main className="shell" style={flavorStyle(city?.id)}>
      <header className="topbar">
        <span className="wordmark" style={{ '--wm-chars': (city ? `${city.name} Hot Takes` : 'Hot Takes').length } as React.CSSProperties}>
          <span className="flame" aria-hidden /> {city ? `${city.name} Hot Takes` : 'Hot Takes'}
        </span>
        <div className="topbar-actions">
          <InstallButton />
          {city && (
            <button className="icon-btn" onClick={() => setSheet('share')} aria-label="Share this city's question">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M12 3v13" /><path d="M7 8l5-5 5 5" /><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
              </svg>
            </button>
          )}
          {cities.length > 0 && <CitySwitcher cities={cities} current={city} />}
        </div>
      </header>

      {city && !voted && <p className="tagline">{flavorFor(city.id).tagline}</p>}
      {state.status === 'loading' && <p className="lede loading">Finding your city…</p>}
      {state.status === 'error' && <p className="error" role="alert">{state.message}</p>}
      {state.status === 'empty' && (
        <section className="hero">
          <p className="eyebrow">{state.city.name}</p>
          <h1 className="prompt">Nothing to fight about yet.</h1>
          <p className="lede">The first {state.city.name} question drops at noon.</p>
        </section>
      )}

      {state.status === 'ready' && state.myOptionId === null && (
        <>
          <VoteScreen city={state.city} question={state.question} onVote={handleVote} />
          <p className="steps">
            <b>Pick a side</b> <i>→</i> <b>say why</b> <i>→</i> <b>be in touch</b>
          </p>
          <button className="how-btn" onClick={() => setSheet('how')}>How it works</button>
        </>
      )}

      {state.status === 'ready' && state.myOptionId !== null && (
        <div className="pane">
          <MatchBanners matches={matches} />
          <TallyCard
            city={state.city} question={state.question} tally={tally} myOptionId={state.myOptionId}
            onChangePick={() => setSheet('pick')}
          />
          <Room
            question={state.question}
            userId={state.userId}
            pseudonym={profile?.pseudonym ?? null}
            handle={profile?.handle ?? null}
            onEditHandle={() => setSheet('handle')}
            onEditName={() => setSheet('name')}
            myOptionId={state.myOptionId}
            tapped={tappedSet}
            matched={matchedSet}
            onTap={handleTap}
          />
          <button className="how-btn" onClick={() => setSheet('how')}>How it works</button>
        </div>
      )}

      {pendingTap && (
        <div className="sheet-backdrop" onClick={() => setPendingTap(null)}>
          <div className="sheet" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <p className="eyebrow">Before you tap</p>
            <h2 className="prompt small">Where can they find you if they tap back?</h2>
            <p className="lede">
              Your tap stays private: they aren't notified and never see who tapped. The room only knows you
              as <b>{uname(profile?.pseudonym)}</b>.
            </p>
            <HandleForm
              profile={profile}
              submitLabel="Save & tap"
              skipLabel="Tap without one"
              onSaved={resolvePendingTap}
              onSkip={resolvePendingTap}
            />
          </div>
        </div>
      )}

      {sheet === 'handle' && (
        <div className="sheet-backdrop" onClick={() => setSheet(null)}>
          <div className="sheet" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <p className="eyebrow">Private contact</p>
            <h2 className="prompt small">Where should a match find you?</h2>
            <p className="lede">
              Everyone in the room sees your public name, <b>{uname(profile?.pseudonym)}</b>. This is separate:
              only someone you match with ever sees it.
            </p>
            <HandleForm
              key={profile?.handle ?? 'none'}
              profile={profile}
              submitLabel="Save private contact"
              skipLabel="Cancel"
              onSaved={async () => { setSheet(null); await refreshProfile() }}
              onSkip={() => setSheet(null)}
            />
          </div>
        </div>
      )}

      {sheet === 'name' && (
        <div className="sheet-backdrop" onClick={() => setSheet(null)}>
          <div className="sheet" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <p className="eyebrow">Public name</p>
            <h2 className="prompt small">What should the room call you?</h2>
            <p className="lede">Everyone in the room sees this next to your takes. It isn't your private contact.</p>
            <NameForm
              current={profile?.pseudonym ?? ''}
              onSaved={async () => { setSheet(null); await refreshProfile() }}
              onCancel={() => setSheet(null)}
            />
          </div>
        </div>
      )}

      {sheet === 'pick' && state.status === 'ready' && (
        <div className="sheet-backdrop" onClick={() => setSheet(null)}>
          <div className="sheet" role="dialog" aria-modal="true" aria-label="Change your pick" onClick={(e) => e.stopPropagation()}>
            <VoteScreen city={state.city} question={state.question} onVote={changePick} compact current={state.myOptionId} />
          </div>
        </div>
      )}

      {sheet === 'share' && city && (
        <div className="sheet-backdrop" onClick={() => setSheet(null)}>
          <div className="sheet" role="dialog" aria-modal="true" aria-label="Share" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-head">
              <p className="eyebrow">Bring someone in</p>
              <button className="close" onClick={() => setSheet(null)} aria-label="Close">×</button>
            </div>
            <Invite city={city} />
          </div>
        </div>
      )}
      {sheet === 'how' && <HowItWorks onClose={() => setSheet(null)} />}
      {moment && <MatchMoment match={moment} onClose={() => setMoment(null)} />}

      {city && (
        <aside className="desk" aria-label="About">
          <p className="eyebrow">One local argument a day</p>
          <h2 className="prompt small">An argument is the best way to connect with people.</h2>
          <p className="lede">
            Every city gets one question at noon. Pick a side, say why in one sentence, and tap "Be in touch"
            on anyone you'd like to keep talking to. Contacts are swapped only when the tap is mutual.
          </p>
          <div className="qr"><QRCodeSVG value={`${window.location.origin}/${city.id}`} size={180} marginSize={2} /></div>
          <p className="desk-note">Scan to play {city.name} on your phone</p>
          <button className="how-btn" onClick={() => setSheet('how')}>How it works</button>
        </aside>
      )}
    </main>
  )
}
