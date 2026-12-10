import { useEffect, useState } from 'react'
import { getTodaysPrompts, type City } from '../lib/api'
import { rememberCity } from '../lib/geo'

type Props = { cities: City[]; current: City | null }

/** Top-right pill: the current city, and a sheet to change it. */
export function CitySwitcher({ cities, current }: Props) {
  const [open, setOpen] = useState(false)
  const [prompts, setPrompts] = useState<Record<string, string> | null>(null)

  useEffect(() => {
    if (!open || prompts) return
    getTodaysPrompts().then(setPrompts).catch(() => setPrompts({}))
  }, [open, prompts])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  function choose(city: City) {
    rememberCity(city.id)
    if (city.id === current?.id) return setOpen(false)
    window.location.assign(`/${city.id}`)
  }

  return (
    <>
      <button className="city-switch" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-expanded={open}>
        <span className="city-switch-dot" aria-hidden />
        <span className="city-switch-name">{current?.name ?? 'Pick a city'}</span>
        <svg className="chev" width="14" height="14" viewBox="0 0 16 16" aria-hidden>
          <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <div className="sheet-backdrop" onClick={() => setOpen(false)}>
          <div className="sheet" role="dialog" aria-modal="true" aria-label="Change city" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-head">
              <p className="eyebrow">Change city</p>
              <button className="close" onClick={() => setOpen(false)} aria-label="Close">×</button>
            </div>
            <ul className="cities">
              {cities.map((c) => (
                <li key={c.id}>
                  <button className={c.id === current?.id ? 'city on' : 'city'} onClick={() => choose(c)}>
                    <span className="city-text">
                      <span className="city-name">{c.name}</span>
                      <span className="city-prompt">
                        {prompts ? (prompts[c.id] ?? 'First question drops at noon') : '…'}
                      </span>
                    </span>
                    <span className="arrow" aria-hidden>→</span>
                  </button>
                </li>
              ))}
            </ul>
            <p className="hint">New question in every city at noon, local time.</p>
          </div>
        </div>
      )}
    </>
  )
}
