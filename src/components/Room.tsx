import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { getMessages, getRoom, postMessage, type Member, type Message, type Question } from '../lib/api'
import { heatStyle } from '../lib/heat'
import { uname } from '../lib/username'

const MAX_LENGTH = 280

type Props = {
  question: Question
  userId: string
  pseudonym: string | null
  handle: string | null
  onEditHandle: () => void
  myOptionId: string
  tapped: Set<string>
  matched: Set<string>
  onTap: (userId: string) => Promise<void>
}

export function Room({ question, userId, pseudonym, handle, onEditHandle, myOptionId, tapped, matched, onTap }: Props) {
  const [members, setMembers] = useState<Record<string, Member>>({})
  const [messages, setMessages] = useState<Message[]>([])
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [live, setLive] = useState(false)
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
    if (tapped.has(id)) return <span className="touch done">Tapped · only you know</span>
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

  const myLabel = labels[myOptionId] ?? 'my pick'
  const voters = Object.keys(members).length
  const hasPosted = messages.some((m) => m.user_id === userId)

  // A take is one sentence tied to a person and their pick. Newest first, and the
  // people who disagree with you come before the people on your side.
  const takes = [...messages].reverse().map((m) => ({ message: m, member: members[m.user_id] }))
  const against = takes.filter((t) => t.member && t.member.option_id !== myOptionId)
  const withMe = takes.filter((t) => !t.member || t.member.option_id === myOptionId)
  const silent = Math.max(0, voters - new Set(messages.map((m) => m.user_id)).size)

  const form = (className: string) => (
    <form className={className} onSubmit={send}>
      <input
        value={draft}
        onChange={(e) => setDraft(e.target.value.slice(0, MAX_LENGTH))}
        placeholder={hasPosted ? 'Add another take…' : `Why ${myLabel}? One sentence.`}
        maxLength={MAX_LENGTH}
        aria-label="Your take"
        enterKeyHint="send"
      />
      <button type="submit" className="send" disabled={sending || !draft.trim()}>
        {hasPosted ? 'Post' : 'Post my take'}
      </button>
    </form>
  )

  const card = ({ message: m, member }: (typeof takes)[number]) => {
    const mine = m.user_id === userId
    return (
      <li key={m.id} className={mine ? 'take mine' : 'take'} style={member ? heatOf(member.option_id) : undefined}>
        <p className="take-pick"><span className="side-dot" aria-hidden /> {member ? labels[member.option_id] : '…'}</p>
        <p className="take-body">{m.body}</p>
        <div className="take-foot">
          <span className="take-who">{mine ? 'You' : member ? uname(member.pseudonym) : 'Guest'}</span>
          {!mine && member && tapControl(m.user_id)}
        </div>
      </li>
    )
  }

  return (
    <section className="room">
      {!hasPosted && (
        <div className="take-prompt">
          <p className="eyebrow">You picked {myLabel}</p>
          <h2 className="prompt small">Now back it up.</h2>
          {form('take-form')}
        </div>
      )}

      {error && <p className="error" role="alert">{error}</p>}

      {takes.length === 0 ? (
        <p className="empty">No takes yet. Yours will be the first one everyone sees.</p>
      ) : (
        <>
          {against.length > 0 && (
            <>
              <h3 className="feed-head">They disagree with you <span>{against.length}</span></h3>
              <ul className="takes">{against.map(card)}</ul>
            </>
          )}
          {withMe.length > 0 && (
            <>
              <h3 className="feed-head">On your side <span>{withMe.length}</span></h3>
              <ul className="takes">{withMe.map(card)}</ul>
            </>
          )}
        </>
      )}

      <p className="room-foot">
        <span className={live ? 'dot live' : 'dot'} aria-hidden /> {voters} voted
        {silent > 0 && ` · ${silent} haven't said why yet`}
        {' · '}you're <b>{uname(pseudonym)}</b>{' · '}
        <button type="button" className="link" onClick={onEditHandle}>
          {handle ? `private contact @${handle}` : 'add a private contact'}
        </button>
      </p>

      {hasPosted && form('composer')}
    </section>
  )
}
