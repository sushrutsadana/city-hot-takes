import { useState } from 'react'
import { saveHandle, type HandleType, type Profile } from '../lib/api'

type Props = { profile: Profile | null; onSaved: () => void; onSkip?: () => void }

const TYPES: { id: HandleType; label: string }[] = [
  { id: 'instagram', label: 'Instagram' },
  { id: 'linkedin', label: 'LinkedIn' },
  { id: 'x', label: 'X' },
]

export function HandleForm({ profile, onSaved, onSkip }: Props) {
  const [type, setType] = useState<HandleType>(profile?.handle_type ?? 'instagram')
  const [handle, setHandle] = useState(profile?.handle ?? '')
  const [consent, setConsent] = useState(profile?.share_consent ?? false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setSaving(true)
    setError(null)
    try {
      await saveHandle(type, handle, consent)
      onSaved()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="handle-form" onSubmit={submit}>
      <div className="segmented" role="radiogroup" aria-label="Network">
        {TYPES.map((t) => (
          <button
            key={t.id} type="button" role="radio" aria-checked={type === t.id}
            className={type === t.id ? 'seg on' : 'seg'} onClick={() => setType(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <input
        value={handle} onChange={(e) => setHandle(e.target.value)} maxLength={60}
        placeholder="your handle" aria-label="Your handle" autoCapitalize="none" autoCorrect="off"
      />
      <label className="consent">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        <span>Share this handle only with people I tap who also tap me back.</span>
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="row">
        {onSkip && <button type="button" className="ghost" onClick={onSkip}>Skip</button>}
        <button type="submit" className="primary" disabled={saving || !handle.trim() || !consent}>
          {saving ? 'Saving…' : 'Save handle'}
        </button>
      </div>
    </form>
  )
}
