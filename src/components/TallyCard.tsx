import type { Question, Tally } from '../lib/api'

type Props = { question: Question; tally: Tally; myOptionId: string }

export function TallyCard({ question, tally, myOptionId }: Props) {
  const total = Object.values(tally).reduce((a, b) => a + b, 0)
  return (
    <section className="card tally">
      <p className="eyebrow">Today's hot take · {total} {total === 1 ? 'vote' : 'votes'}</p>
      <h2 className="prompt small">{question.prompt}</h2>
      <ul className="bars">
        {question.options.map((o) => {
          const count = tally[o.id] ?? 0
          const pct = total ? Math.round((count / total) * 100) : 0
          return (
            <li key={o.id} className={o.id === myOptionId ? 'bar mine' : 'bar'}>
              <span className="bar-fill" style={{ width: `${pct}%` }} />
              <span className="bar-label">{o.label}{o.id === myOptionId && ' · you'}</span>
              <span className="bar-count">{pct}%</span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
