import { useState } from 'react'
import { setUsername } from '../lib/api'

type Props = { current: string; onSaved: () => void; onCancel: () => void }

const VALID = /^[A-Za-z0-9_-]{3,20}$/

/** Reddit-style: you start with a generated name and can swap it for any free one. */
export function NameForm({ current, onSaved, onCancel }: Props) {
  const [name, setName] = useState(current.trim().replace(/[\s]+/g, '_'))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const ok = VALID.test(name)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!ok) return
    setSaving(true)
    setError(null)
    try {
      await setUsername(name)
      onSaved()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save')
      setSaving(false)
    }
  }

  return (
    <form className="handle-form" onSubmit={submit}>
      <label className="name-field">
        <span aria-hidden>u/</span>
        <input
          value={name} onChange={(e) => setName(e.target.value.replace(/\s+/g, '_').slice(0, 20))} autoFocus
          aria-label="Public name" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={20}
        />
      </label>
      <p className="consent">3 to 20 letters, numbers, _ or -. Taken names aren't allowed.</p>
      {error && <p className="error" role="alert">{error}</p>}
      <button type="submit" className="primary wide" disabled={saving || !ok}>{saving ? 'Saving…' : 'Save name'}</button>
      <button type="button" className="ghost wide" onClick={onCancel}>Cancel</button>
    </form>
  )
}
