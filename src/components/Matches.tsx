import type { Match, Profile } from '../lib/api'
import { HandleForm } from './HandleForm'

type Props = { matches: Match[]; profile: Profile | null; tapsSent: number; onProfileSaved: () => void }

const NETWORK = { instagram: 'Instagram', linkedin: 'LinkedIn', x: 'X' } as const

function profileUrl(type: Match['handle_type'], handle: string): string {
  const h = encodeURIComponent(handle)
  if (type === 'instagram') return `https://instagram.com/${h}`
  if (type === 'linkedin') return `https://www.linkedin.com/in/${h}`
  return `https://x.com/${h}`
}

export function Matches({ matches, profile, tapsSent, onProfileSaved }: Props) {
  return (
    <section className="matches">
      <div className="card">
        <p className="eyebrow">Mutual matches</p>
        {matches.length === 0 ? (
          <p className="lede">
            No matches yet. Tap "Be in touch" on someone in the room. If they tap you too, you'll both see
            each other's handle here. Nobody is told about a one-way tap.
          </p>
        ) : (
          <ul className="match-list">
            {matches.map((m) => (
              <li key={m.user_id} className="match">
                <span className="name">{m.pseudonym}</span>
                {m.handle && m.handle_type ? (
                  <a href={profileUrl(m.handle_type, m.handle)} target="_blank" rel="noopener noreferrer">
                    {NETWORK[m.handle_type]} · @{m.handle}
                  </a>
                ) : (
                  <span className="muted">Matched, but they haven't added a handle yet.</span>
                )}
              </li>
            ))}
          </ul>
        )}
        <p className="hint">You've sent {tapsSent} {tapsSent === 1 ? 'tap' : 'taps'} in this debate. Limit: 10 a day.</p>
      </div>

      <div className="card">
        <p className="eyebrow">Your handle · private</p>
        <p className="lede">
          {profile?.handle
            ? 'Only people you match with can see this. It never appears in the room.'
            : 'Optional. Add one handle so a mutual match has a way to reach you. It never appears in the room.'}
        </p>
        <HandleForm key={profile?.handle ?? 'none'} profile={profile} onSaved={onProfileSaved} />
      </div>
    </section>
  )
}
