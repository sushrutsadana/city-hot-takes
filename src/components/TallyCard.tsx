import type { City, Question, Tally } from '../lib/api'
import { heatStyle } from '../lib/heat'

type Props = { city?: City; question: Question; tally: Tally; myOptionId: string; onChangePick?: () => void }

/** The whole result in one bar: every side is a segment, yours is outlined. */
export function TallyCard({ question, tally, myOptionId, onChangePick }: Props) {
  const total = Object.values(tally).reduce((a, b) => a + b, 0)
  const pct = (id: string) => (total ? Math.round(((tally[id] ?? 0) / total) * 100) : 0)
  const n = question.options.length
  return (
    <section className="split">
      <h2 className="prompt small">{question.prompt}</h2>
      <div className="split-bar" role="img" aria-label="How the room voted">
        {question.options.map((o, i) => (tally[o.id] ?? 0) > 0 && (
          <span key={o.id} className={o.id === myOptionId ? 'seg-fill mine' : 'seg-fill'} style={{ ...heatStyle(i, n), flexGrow: tally[o.id] }} />
        ))}
      </div>
      <ul className="split-legend">
        {question.options.map((o, i) => (
          <li key={o.id} className={o.id === myOptionId ? 'mine' : ''} style={heatStyle(i, n)}>
            <span className="side-dot" aria-hidden /> {o.label} <b>{pct(o.id)}%</b>{o.id === myOptionId && <em className="you-tag">you</em>}
          </li>
        ))}
      </ul>
      <p className="split-meta">
        {total} {total === 1 ? 'vote' : 'votes'}
        {onChangePick && <> · <button className="link" onClick={onChangePick}>change pick</button></>}
      </p>
    </section>
  )
}
