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
