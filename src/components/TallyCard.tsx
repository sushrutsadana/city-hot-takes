import type { Question, Tally } from '../lib/api'
import { heatStyle } from '../lib/heat'

type Props = { question: Question; tally: Tally; myOptionId: string }

export function TallyCard({ question, tally, myOptionId }: Props) {
  const total = Object.values(tally).reduce((a, b) => a + b, 0)
  return (
    <section className="card tally">
      <p className="eyebrow">Today's hot take · {total} {total === 1 ? 'vote' : 'votes'}</p>
      <h2 className="prompt small">{question.prompt}</h2>
      <ul className="bars">
        {question.options.map((o, i) => {
          const count = tally[o.id] ?? 0
          const pct = total ? Math.round((count / total) * 100) : 0
          return (
            <li key={o.id} className={o.id === myOptionId ? 'bar mine' : 'bar'} style={heatStyle(i, question.options.length)}>
              <span className="bar-fill" style={{ width: `${pct}%` }} />
              <span className="bar-label">{o.label}{o.id === myOptionId && <em className="you-tag">your pick</em>}</span>
              <span className="bar-count">{pct}%</span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
