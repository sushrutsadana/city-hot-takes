import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { getMessages, getRoom, postMessage, type Member, type Message, type Question } from '../lib/api'
import { heatStyle } from '../lib/heat'

const MAX_LENGTH = 280

type Props = {
  question: Question
  userId: string
  tapped: Set<string>
  matched: Set<string>
  onTap: (userId: string) => Promise<void>
}

export function Room({ question, userId, tapped, matched, onTap }: Props) {
  const [members, setMembers] = useState<Record<string, Member>>({})
  const [messages, setMessages] = useState<Message[]>([])
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [live, setLive] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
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

  const headcount = Object.keys(members).length

  return (
    <section className="room">
      <div className="room-meta">
        <span className={live ? 'dot live' : 'dot'} aria-hidden />
        {headcount} in the room{live ? ' · live' : ' · connecting…'}
      </div>

      <ol className="messages">
        {messages.length === 0 && (
          <li className="empty">
            Nobody has posted yet. Be first: defend your pick in one sentence.
          </li>
        )}
        {messages.map((m) => {
          const member = members[m.user_id]
          const mine = m.user_id === userId
          return (
            <li key={m.id} className={mine ? 'message mine' : 'message'}>
              <div className="message-head">
                <span className="name">{mine ? 'You' : member?.pseudonym ?? 'Guest'}</span>
                {member && (
                  <span className="badge" style={heatStyle(heatIndex[member.option_id] ?? 0, question.options.length)}>
                    {labels[member.option_id] ?? member.option_id}
                  </span>
                )}
                {!mine && member && (
                  matched.has(m.user_id) ? (
                    <span className="touch done">Matched</span>
                  ) : tapped.has(m.user_id) ? (
                    <span className="touch done">Tapped</span>
                  ) : (
                    <button className="touch" onClick={() => onTap(m.user_id).catch((e) => setError(e.message))}>
                      Be in touch
                    </button>
                  )
                )}
              </div>
              <p className="body">{m.body}</p>
            </li>
          )
        })}
        <div ref={bottomRef} />
      </ol>

      {error && <p className="error" role="alert">{error}</p>}

      <form className="composer" onSubmit={send}>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value.slice(0, MAX_LENGTH))}
          placeholder="Defend your pick in one sentence."
          maxLength={MAX_LENGTH}
          aria-label="Your message"
          enterKeyHint="send"
        />
        <span className="count">{MAX_LENGTH - draft.length}</span>
        <button type="submit" disabled={sending || !draft.trim()}>Send</button>
      </form>
    </section>
  )
}
