import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { getMessages, getRoom, postMessage, type Member, type Message, type Question } from '../lib/api'
import { heatStyle } from '../lib/heat'
import { flavorFor } from '../lib/flavor'

const MAX_LENGTH = 280
const ROSTER_LIMIT = 8
const PEOPLE_LIMIT = 4

type Props = {
  question: Question
  userId: string
  pseudonym: string | null
  myOptionId: string
  tapped: Set<string>
  matched: Set<string>
  onTap: (userId: string) => Promise<void>
}

export function Room({ question, userId, pseudonym, myOptionId, tapped, matched, onTap }: Props) {
  const [members, setMembers] = useState<Record<string, Member>>({})
  const [messages, setMessages] = useState<Message[]>([])
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [live, setLive] = useState(false)
  const [showAll, setShowAll] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const membersRef = useRef(members)
  membersRef.current = members

  const labels = useMemo(
    () => Object.fromEntries(question.options.map((o) => [o.id, o.label])),
    [question],
  )
  const heatIndex = useMemo(
    () => Object.fromEntries(question.options.map((o, i) => [o.id, i])),
    [question],
  )
  const heatOf = (optionId: string) => heatStyle(heatIndex[optionId] ?? 0, question.options.length)

  function tapControl(id: string) {
    if (matched.has(id)) return <span className="touch done matched">Matched 🔥</span>
    if (tapped.has(id)) return <span className="touch done">Tapped · private</span>
    return (
      <button className="touch" onClick={() => onTap(id).catch((e) => setError(e.message))}>
        Be in touch
      </button>
    )
  }

  const refreshRoom = useCallback(async () => {
    try {
      const roster = await getRoom(question.id)
      setMembers(Object.fromEntries(roster.map((m) => [m.user_id, m])))
    } catch { /* keep the last roster */ }
  }, [question.id])

  const addMessages = useCallback((incoming: Message[]) => {
    setMessages((current) => {
      const seen = new Set(current.map((m) => m.id))
      const merged = [...current, ...incoming.filter((m) => !seen.has(m.id))]
      return merged.sort((a, b) => a.id - b.id)
    })
  }, [])

  useEffect(() => {
    let cancelled = false
    refreshRoom()
    getMessages(question.id).then((rows) => { if (!cancelled) addMessages(rows) }).catch(() => {})

    const channel = supabase
      .channel(`room:${question.id}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `question_id=eq.${question.id}` },
        (payload) => {
          const message = payload.new as Message
          addMessages([message])
          // Someone who voted after we loaded the roster: fetch their pseudonym and badge.
          if (!membersRef.current[message.user_id]) refreshRoom()
        },
      )
      // Database changes start streaming a moment after SUBSCRIBED; catch up once they do.
      .on('system', {}, () => { getMessages(question.id).then(addMessages).catch(() => {}) })
      .subscribe((status) => {
        setLive(status === 'SUBSCRIBED')
        // Catch up on anything posted while the socket was connecting or reconnecting.
        if (status === 'SUBSCRIBED') getMessages(question.id).then(addMessages).catch(() => {})
      })

    const rosterTimer = setInterval(refreshRoom, 15000)
    // Safety net for flaky mobile connections: merge in anything Realtime missed.
    const catchUpTimer = setInterval(() => { getMessages(question.id).then(addMessages).catch(() => {}) }, 10000)
    return () => {
      cancelled = true
      clearInterval(rosterTimer)
      clearInterval(catchUpTimer)
      supabase.removeChannel(channel)
    }
  }, [question.id, refreshRoom, addMessages])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'end' })
  }, [messages.length])

  // After you change your pick, refetch the roster so your own badge updates at once.
  useEffect(() => { refreshRoom() }, [myOptionId, refreshRoom])

  async function send(event: React.FormEvent) {
    event.preventDefault()
    const body = draft.trim()
    if (!body || sending) return
    setSending(true)
    setError(null)
    try {
      await postMessage(question.id, body)
      setDraft('')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not send')
    } finally {
      setSending(false)
    }
  }

  function startWith(text: string) {
    setDraft(text)
    inputRef.current?.focus()
  }

  // Others first, newest voters last; you are always shown at the front.
  const roster = useMemo(() => {
    const others = Object.values(members).filter((m) => m.user_id !== userId)
    const me = members[userId]
    return me ? [me, ...others] : others
  }, [members, userId])
  const headcount = roster.length
  const others = roster.filter((m) => m.user_id !== userId)
  const myLabel = labels[myOptionId] ?? 'my pick'
  const sameSide = roster.filter((m) => m.user_id !== userId && m.option_id === myOptionId).length
  const otherSide = roster.filter((m) => m.user_id !== userId && m.option_id !== myOptionId).length

  return (
    <section className="room">
      <div className="room-head">
        <div className="room-meta">
          <span className={live ? 'dot live' : 'dot'} aria-hidden />
          <b>{headcount}</b> in the room{live ? ' · live' : ' · connecting…'}
        </div>
        <ul className="roster" aria-label="Who's here">
          {roster.slice(0, ROSTER_LIMIT).map((m) => (
            <li key={m.user_id} className="avatar" style={heatOf(m.option_id)} title={`${m.pseudonym} · ${labels[m.option_id]}`}>
              {m.pseudonym[0]}
            </li>
          ))}
          {headcount > ROSTER_LIMIT && <li className="avatar more">+{headcount - ROSTER_LIMIT}</li>}
        </ul>
      </div>

      {others.length > 0 && (
        <ul className="people" aria-label="Everyone in the room">
          {(showAll ? others : others.slice(0, PEOPLE_LIMIT)).map((m) => (
            <li key={m.user_id} className="person">
              <span className="avatar" style={heatOf(m.option_id)} aria-hidden>{m.pseudonym[0]}</span>
              <span className="person-text">
                <span className="name">{m.pseudonym}</span>
                <span className="badge" style={heatOf(m.option_id)}>{labels[m.option_id] ?? m.option_id}</span>
              </span>
              {tapControl(m.user_id)}
            </li>
          ))}
          {others.length > PEOPLE_LIMIT && (
            <li>
              <button className="link" onClick={() => setShowAll((v) => !v)}>
                {showAll ? 'Show fewer' : `Show all ${others.length}`}
              </button>
            </li>
          )}
        </ul>
      )}

      <ol className="messages">
        {messages.length === 0 && (
          <li className="empty">
            <p className="empty-title">
              {headcount <= 1 ? 'You\'re first in.' : `${headcount} people voted. Nobody's said why.`}
            </p>
            <p className="lede">
              {otherSide > 0
                ? `${otherSide} ${otherSide === 1 ? 'person' : 'people'} disagree with you${sameSide > 0 ? ` and ${sameSide} ${sameSide === 1 ? 'has' : 'have'} your back` : ''}. Say why ${myLabel} wins.`
                : `Defend ${myLabel} in one sentence. Everyone who votes lands here.`}
            </p>
          </li>
        )}
        {messages.map((m, i) => {
          const member = members[m.user_id]
          const mine = m.user_id === userId
          const continued = i > 0 && messages[i - 1].user_id === m.user_id
          return (
            <li key={m.id} className={['message', mine ? 'mine' : '', continued ? 'continued' : ''].join(' ').trim()}>
              {!continued && (
                <span className="avatar" style={member ? heatOf(member.option_id) : undefined} aria-hidden>
                  {(mine ? pseudonym : member?.pseudonym)?.[0] ?? '?'}
                </span>
              )}
              <div className="bubble">
                {!continued && (
                  <div className="message-head">
                    <span className="name">{mine ? 'You' : member?.pseudonym ?? 'Guest'}</span>
                    {member && (
                      <span className="badge" style={heatOf(member.option_id)}>
                        {labels[member.option_id] ?? member.option_id}
                      </span>
                    )}
                    {!mine && matched.has(m.user_id) && <span className="touch done matched">Matched 🔥</span>}
                  </div>
                )}
                <p className="body">{m.body}</p>
              </div>
            </li>
          )
        })}
        <div ref={bottomRef} />
      </ol>

      {error && <p className="error" role="alert">{error}</p>}

      <form className="composer" onSubmit={send}>
        {draft === '' && (
          <div className="starters" aria-label="Starters">
            <button type="button" className="starter" onClick={() => startWith(`${myLabel}, because `)}>{myLabel}, because…</button>
            {(flavorFor(question.city_id).starters ?? ['Unpopular opinion: ', 'Change my mind: ']).map((s) => (
              <button key={s} type="button" className="starter" onClick={() => startWith(s)}>{s.trim()}</button>
            ))}
          </div>
        )}
        <div className="composer-row">
          {pseudonym && (
            <span className="avatar me" style={heatOf(myOptionId)} title={`You're ${pseudonym}`} aria-hidden>
              {pseudonym[0]}
            </span>
          )}
          <input
            ref={inputRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value.slice(0, MAX_LENGTH))}
            placeholder={`Why ${myLabel}? One sentence.`}
            maxLength={MAX_LENGTH}
            aria-label="Your message"
            enterKeyHint="send"
          />
          <button type="submit" className="send" disabled={sending || !draft.trim()} aria-label="Send">
            <span>Send</span> <span className="arrow" aria-hidden>→</span>
          </button>
        </div>
        <p className="composer-note">
          Posting as <b>{pseudonym ?? '…'}</b>{draft.length > 200 && ` · ${MAX_LENGTH - draft.length} left`}
        </p>
      </form>
    </section>
  )
}
