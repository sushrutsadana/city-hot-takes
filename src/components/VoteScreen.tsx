import { useState } from 'react'
import type { Question } from '../lib/api'

type Props = { question: Question; onVote: (optionId: string) => Promise<void> }

export function VoteScreen({ question, onVote }: Props) {
  const [pending, setPending] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function choose(optionId: string) {
    setPending(optionId)
    setError(null)
    try {
      await onVote(optionId)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save your vote')
      setPending(null)
    }
  }

  return (
    <section className="card vote">
      <p className="eyebrow">Today's hot take</p>
      <h2 className="prompt">{question.prompt}</h2>
      <div className="options">
        {question.options.map((o) => (
          <button key={o.id} className="option" disabled={pending !== null} onClick={() => choose(o.id)}>
            {o.label}
            {pending === o.id && <span className="spinner" aria-hidden />}
          </button>
        ))}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <p className="hint">One vote. No sign-up. Vote to see the tally and join the debate.</p>
    </section>
  )
}
