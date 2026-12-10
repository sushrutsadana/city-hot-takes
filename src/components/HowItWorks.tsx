const STEPS = [
  { title: 'Pick a side', body: 'One question per city, every day at noon. One tap, no sign-up.' },
  { title: 'Say why', body: 'One sentence, under a random public name like u/Salty_Raptor_40.' },
  { title: 'Tap "Be in touch"', body: "On anyone whose take you love or can't stand. They aren't told, and nobody sees who tapped." },
  { title: "If they tap back, it's mutual", body: "Only then do you both see each other's private contact. Otherwise nothing is shared." },
]

export function HowItWorks({ onClose }: { onClose: () => void }) {
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="How it works" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <p className="eyebrow">How it works</p>
          <button className="close" onClick={onClose} aria-label="Close">×</button>
        </div>
        <h2 className="prompt small">An argument is the easiest way to meet someone.</h2>
        <ol className="how">
          {STEPS.map((s, i) => (
            <li key={s.title}>
              <span className="how-num" aria-hidden>{i + 1}</span>
              <div>
                <b>{s.title}</b>
                <p>{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
        <button className="primary wide" onClick={onClose}>Got it</button>
      </div>
    </div>
  )
}
