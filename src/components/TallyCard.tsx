import type { City, Question, Tally } from '../lib/api'
import { heatStyle } from '../lib/heat'

type Props = { city?: City; question: Question; tally: Tally; myOptionId: string; onChangePick?: () => void }

export function TallyCard({ question, tally, myOptionId, onChangePick }: Props) {
  const total = Object.values(tally).reduce((a, b) => a + b, 0)
  const mine = tally[myOptionId] ?? 0
  const withYou = total ? Math.round((mine / total) * 100) : 0
  return (
    <section className="card tally">
      <p className="eyebrow tally-head">
        <span>{total} {total === 1 ? 'vote' : 'votes'}{total > 1 && ` · ${withYou}% with you`}</span>
        {onChangePick && <button className="link" onClick={onChangePick}>Change pick</button>}
      </p>
      <h2 className="prompt small">{question.prompt}</h2>
      <ul className="bars">
        {question.options.map((o, i) => {
          const count = tally[o.id] ?? 0
          const pct = total ? Math.round((count / total) * 100) : 0
          return (
            <li key={o.id} className={o.id === myOptionId ? 'bar mine' : 'bar'} style={heatStyle(i, question.options.length)}>
              <span className="bar-fill" style={{ width: `${pct}%` }} />
              <span className="bar-label">{o.label}{o.id === myOptionId && <em className="you-tag">you</em>}</span>
              <span className="bar-count">{pct}%</span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
