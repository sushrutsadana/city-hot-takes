import { QRCodeSVG } from 'qrcode.react'
import type { City } from '../lib/api'

export function Invite({ city }: { city: City }) {
  const url = `${window.location.origin}/${city.id}`
  const canShare = typeof navigator.share === 'function'

  function share() {
    navigator.share({ title: `${city.name} Hot Takes`, text: `Vote on today's ${city.name} hot take`, url }).catch(() => {})
  }

  return (
    <div className="invite">
      <p className="eyebrow">Bring someone in</p>
      <div className="qr"><QRCodeSVG value={url} size={220} marginSize={2} /></div>
      <p className="lede">Scan to vote on today's {city.name} question. No sign-up.</p>
      <p className="url">{url.replace(/^https?:\/\//, '')}</p>
      {canShare && <button className="primary wide" onClick={share}>Share link</button>}
    </div>
  )
}
