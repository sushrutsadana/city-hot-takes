import { useState } from 'react'
import { saveHandle, type HandleType, type Profile } from '../lib/api'

type Props = {
  profile: Profile | null
  submitLabel: string
  skipLabel?: string
  onSaved: () => void
  onSkip?: () => void
}

const TYPES: { id: HandleType; label: string }[] = [
  { id: 'instagram', label: 'Instagram' },
  { id: 'linkedin', label: 'LinkedIn' },
  { id: 'x', label: 'X' },
]

export function HandleForm({ profile, submitLabel, skipLabel, onSaved, onSkip }: Props) {
  const [type, setType] = useState<HandleType>(profile?.handle_type ?? 'instagram')
  const [handle, setHandle] = useState(profile?.handle ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setSaving(true)
    setError(null)
    try {
      // Pressing the clearly labelled button below is the explicit consent to share on a mutual match.
      await saveHandle(type, handle, true)
      onSaved()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save')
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
        value={handle} onChange={(e) => setHandle(e.target.value)} maxLength={60} autoFocus
        placeholder={`your ${TYPES.find((t) => t.id === type)?.label} username`} aria-label="Your username on that network" autoCapitalize="none" autoCorrect="off"
      />
      <p className="consent">
        By saving, you agree to share this only with people you tap who also tap you back.
        It never appears in the room.
      </p>
      {error && <p className="error" role="alert">{error}</p>}
      <button type="submit" className="primary wide" disabled={saving || !handle.trim()}>
        {saving ? 'Saving…' : submitLabel}
      </button>
      {onSkip && (
        <button type="button" className="ghost wide" onClick={onSkip}>{skipLabel ?? 'Skip'}</button>
      )}
    </form>
  )
}
