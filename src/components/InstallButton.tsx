import { useEffect, useState } from 'react'
import { isIOS, isStandalone, type InstallPromptEvent } from '../lib/install'

/**
 * "Add to home screen". Chrome/Android hands us an install prompt; iOS has none, so we show the
 * two Safari taps instead. Hidden once the app is already running from the home screen.
 */
export function InstallButton() {
  const [prompt, setPrompt] = useState<InstallPromptEvent | null>(null)
  const [open, setOpen] = useState(false)
  const [installed, setInstalled] = useState(() => isStandalone())

  useEffect(() => {
    const onPrompt = (e: Event) => { e.preventDefault(); setPrompt(e as InstallPromptEvent) }
    const onInstalled = () => { setInstalled(true); setOpen(false) }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  if (installed) return null

  async function install() {
    if (prompt) {
      await prompt.prompt()
      const { outcome } = await prompt.userChoice
      if (outcome === 'accepted') setInstalled(true)
      setPrompt(null)
      return
    }
    setOpen(true)
  }

  return (
    <>
      <button className="icon-btn" onClick={install} aria-label="Add to home screen" title="Add to home screen">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <rect x="3" y="3" width="18" height="18" rx="4" /><path d="M12 8v8" /><path d="M8 12h8" />
        </svg>
      </button>

      {open && (
        <div className="sheet-backdrop" onClick={() => setOpen(false)}>
          <div className="sheet" role="dialog" aria-modal="true" aria-label="Add to home screen" onClick={(e) => e.stopPropagation()}>
            <p className="eyebrow">Add to home screen</p>
            <h2 className="prompt small">Keep today's debate one tap away.</h2>
            {isIOS() ? (
              <ol className="install-steps">
                <li>Tap the <b>Share</b> button at the bottom of Safari.</li>
                <li>Scroll down and tap <b>Add to Home Screen</b>.</li>
                <li>Tap <b>Add</b>. That's it.</li>
              </ol>
            ) : (
              <ol className="install-steps">
                <li>Open the browser menu (the three dots).</li>
                <li>Tap <b>Install app</b> or <b>Add to Home screen</b>.</li>
              </ol>
            )}
            <p className="hint">A new question lands here every day at noon.</p>
            <button className="primary wide" style={{ marginTop: 16 }} onClick={() => setOpen(false)}>Got it</button>
          </div>
        </div>
      )}
    </>
  )
}
