import { useState } from 'react'
import type { City, Question } from '../lib/api'
import { heatStyle } from '../lib/heat'

type Props = { city: City; question: Question; onVote: (optionId: string) => Promise<void>; compact?: boolean; current?: string | null }

export function VoteScreen({ city, question, onVote, compact = false, current = null }: Props) {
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
    <section className={compact ? 'vote-compact' : 'hero'}>
      <p className="eyebrow">{compact ? 'Change your pick' : `${city.name} · today's hot take`}</p>
      {compact ? <h2 className="prompt small">{question.prompt}</h2> : <h1 className="prompt">{question.prompt}</h1>}
      <div className="options">
        {question.options.map((o, i) => (
          <button
            key={o.id}
            className={pending === o.id ? 'option picked' : o.id === current ? 'option current' : 'option'}
            style={heatStyle(i, question.options.length)}
            disabled={pending !== null || o.id === current}
            onClick={() => choose(o.id)}
          >
            <span className="heat-chip">{i + 1}</span>
            <span className="option-label">{o.label}</span>
            {pending === o.id ? <span className="spinner" aria-hidden /> : <span className="arrow" aria-hidden>→</span>}
          </button>
        ))}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {!compact && <p className="hint">Milder at the top, hotter at the bottom. One vote per person.</p>}
    </section>
  )
}
