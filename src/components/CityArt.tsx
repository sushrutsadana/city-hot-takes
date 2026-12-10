/** Original illustrations, one per city. Drawn as inline SVG so they stay sharp and need no image files. */

function TorontoArt() {
  return (
    <svg className="city-art" viewBox="0 0 340 190" role="img" aria-label="A smug CN Tower with a flame on its antenna says it is not overrated, while a raccoon peeks out of a green bin and a streetcar short turns">
      {/* skyline */}
      <g fill="#F3D2B3">
        <rect x="18" y="96" width="34" height="76" rx="2" />
        <rect x="58" y="72" width="26" height="100" rx="2" />
        <rect x="92" y="112" width="30" height="60" rx="2" />
        <rect x="214" y="84" width="30" height="88" rx="2" />
        <rect x="250" y="106" width="38" height="66" rx="2" />
        <rect x="294" y="124" width="28" height="48" rx="2" />
      </g>
      <g fill="#FBE6CF">
        <rect x="64" y="80" width="5" height="7" /><rect x="74" y="80" width="5" height="7" />
        <rect x="64" y="94" width="5" height="7" /><rect x="74" y="94" width="5" height="7" />
        <rect x="221" y="93" width="5" height="7" /><rect x="232" y="93" width="5" height="7" />
        <rect x="221" y="107" width="5" height="7" /><rect x="232" y="107" width="5" height="7" />
      </g>
      <rect x="0" y="171" width="340" height="3" rx="1.5" fill="#1F1410" opacity="0.18" />

      {/* CN Tower */}
      <path d="M153 172 L159 78 h12 L177 172 Z" fill="#D8D2CC" />
      <path d="M165 78 v94" stroke="#B9B1A9" strokeWidth="2" />
      <rect x="160.5" y="30" width="9" height="34" rx="2" fill="#D8D2CC" />
      <path d="M165 30 V14" stroke="#8C847D" strokeWidth="3" strokeLinecap="round" />
      {/* flame on the antenna */}
      <path d="M165 -2c2 6 9 8 9 15a9 9 0 0 1-18 0c0-4 2-6 4-8 0 2 1 4 3 4 1-3 2-6 2-11z" fill="#F0361D" transform="translate(0 2)" />
      <path d="M165 7c1 3 4 4 4 7a4 4 0 0 1-8 0c0-2 1-3 2-4 1 1 1 2 2-3z" fill="#FFD23F" transform="translate(0 2)" />
      {/* pod with a face */}
      <rect x="150" y="52" width="30" height="10" rx="5" fill="#B9B1A9" />
      <rect x="141" y="60" width="48" height="22" rx="11" fill="#E9E4DF" stroke="#8C847D" strokeWidth="1.5" />
      <path d="M149 64.5 l9 2.5 M181 64.5 l-9 2.5" stroke="#1F1410" strokeWidth="2" strokeLinecap="round" />
      <circle cx="155" cy="71" r="4" fill="#fff" /><circle cx="175" cy="71" r="4" fill="#fff" />
      <circle cx="156.4" cy="71.6" r="1.9" fill="#1F1410" /><circle cx="176.4" cy="71.6" r="1.9" fill="#1F1410" />
      <path d="M160 77.5 q6 3 11 -1" fill="none" stroke="#1F1410" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M195 62 c2 4 4 5 4 8 a4 4 0 0 1-8 0 c0-3 2-4 4-8z" fill="#7CC4F0" />

      {/* speech bubble */}
      <g transform="translate(196 22)">
        <path d="M10 0 h114 a10 10 0 0 1 10 10 v20 a10 10 0 0 1-10 10 H34 l-16 12 3-12 H10 a10 10 0 0 1-10-10 V10 a10 10 0 0 1 10-10z" fill="#fff" stroke="#1F1410" strokeWidth="2" strokeLinejoin="round" />
        <text x="67" y="26" textAnchor="middle" className="city-art-shout">I'M NOT OVERRATED.</text>
      </g>

      {/* raccoon in a green bin */}
      <g transform="translate(22 108)">
        <path d="M22 16 l-6 -11 12 5z M52 16 l6 -11 -12 5z" fill="#6E6A66" />
        <ellipse cx="37" cy="26" rx="20" ry="15" fill="#9A9590" />
        <path d="M18 24 q19 -10 38 0 q-4 10 -19 10 t-19 -10z" fill="#2B2623" />
        <circle cx="29" cy="25" r="3.2" fill="#fff" /><circle cx="45" cy="25" r="3.2" fill="#fff" />
        <circle cx="29.8" cy="25.6" r="1.5" fill="#1F1410" /><circle cx="45.8" cy="25.6" r="1.5" fill="#1F1410" />
        <ellipse cx="37" cy="33" rx="6" ry="4.5" fill="#EDE8E3" />
        <circle cx="37" cy="31.5" r="2" fill="#1F1410" />
        <path d="M4 34 h66 l-2 6 H6z" fill="#226B43" />
        <path d="M8 40 h58 l-4 24 H12z" fill="#2E8B57" />
        <circle cx="16" cy="38" r="3.5" fill="#9A9590" /><circle cx="58" cy="38" r="3.5" fill="#9A9590" />
        <path d="M30 50 l7 -6 7 6 M32 56 h10" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" opacity="0.85" />
      </g>

      {/* streetcar */}
      <g transform="translate(212 126)">
        <path d="M44 2 l10 -12 h18 l10 12" fill="none" stroke="#1F1410" strokeWidth="1.5" />
        <rect x="0" y="2" width="118" height="38" rx="9" fill="#DA291C" />
        <rect x="0" y="27" width="118" height="6" fill="#fff" />
        <rect x="30" y="5" width="58" height="9" rx="2" fill="#1F1410" />
        <text x="59" y="12.4" textAnchor="middle" className="city-art-sign">SHORT TURN</text>
        <g fill="#CFEAF7">
          <rect x="8" y="8" width="16" height="15" rx="3" /><rect x="30" y="16" width="16" height="9" rx="2" />
          <rect x="51" y="16" width="16" height="9" rx="2" /><rect x="72" y="16" width="16" height="9" rx="2" />
          <rect x="94" y="8" width="16" height="15" rx="3" />
        </g>
        <circle cx="24" cy="42" r="5" fill="#1F1410" /><circle cx="94" cy="42" r="5" fill="#1F1410" />
      </g>
    </svg>
  )
}

export function CityArt({ cityId }: { cityId: string }) {
  if (cityId === 'toronto') return <TorontoArt />
  return null
}
