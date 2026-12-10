import type { Match } from '../lib/api'
import { uname } from '../lib/username'

const NETWORK = { instagram: 'Instagram', linkedin: 'LinkedIn', x: 'X' } as const

function profileUrl(type: NonNullable<Match['handle_type']>, handle: string): string {
  const h = encodeURIComponent(handle)
  if (type === 'instagram') return `https://instagram.com/${h}`
  if (type === 'linkedin') return `https://www.linkedin.com/in/${h}`
  return `https://x.com/${h}`
}

/** Mutual matches, pinned above the room. Only you and the other person ever see these. */
export function MatchBanners({ matches }: { matches: Match[] }) {
  if (matches.length === 0) return null
  return (
    <ul className="match-list" aria-live="polite">
      {matches.map((m) => (
        <li key={m.user_id} className="match">
          <span className="match-title">It's mutual 🔥 {uname(m.pseudonym)}</span>
          {m.handle && m.handle_type ? (
            <a href={profileUrl(m.handle_type, m.handle)} target="_blank" rel="noopener noreferrer">
              {NETWORK[m.handle_type]} · @{m.handle}
            </a>
          ) : (
            <span className="muted">They haven't added a private contact yet. It'll appear here when they do.</span>
          )}
          <span className="match-note">Private. Only the two of you can see this.</span>
        </li>
      ))}
    </ul>
  )
}

/** The payoff: a full-screen moment the first time a tap turns out to be mutual. */
export function MatchMoment({ match, onClose }: { match: Match; onClose: () => void }) {
  return (
    <div className="moment" role="dialog" aria-modal="true" aria-label="It's mutual">
      <p className="moment-flame" aria-hidden>🔥</p>
      <h2 className="moment-title">It's mutual</h2>
      <p className="moment-sub">You and <b>{uname(match.pseudonym)}</b> both tapped "Be in touch".</p>
      {match.handle && match.handle_type ? (
        <a className="moment-contact" href={profileUrl(match.handle_type, match.handle)} target="_blank" rel="noopener noreferrer">
          <span>{NETWORK[match.handle_type]}</span>
          <b>@{match.handle}</b>
        </a>
      ) : (
        <p className="moment-sub">They haven't added a private contact yet. It will appear at the top of the room when they do.</p>
      )}
      <p className="moment-note">Only the two of you can see this.</p>
      <button className="moment-close" onClick={onClose}>Back to the debate</button>
    </div>
  )
}
