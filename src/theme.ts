/** Theme options for comparing looks. ?theme=<name> picks one and remembers it. */
const THEMES = ['cream', 'daylight', 'sunset', 'midnight'] as const
type Theme = (typeof THEMES)[number]
const KEY = 'hot-takes-theme'
const DEFAULT: Theme = 'cream'

function apply(theme: Theme) {
  // Cream is the default in index.css, so it needs no override.
  if (theme === DEFAULT) document.documentElement.removeAttribute('data-theme')
  else document.documentElement.setAttribute('data-theme', theme)
}

export function initTheme() {
  const params = new URLSearchParams(window.location.search)
  const asked = params.get('theme') as Theme | null
  // Cream unless the URL asks for another look. Nothing is remembered, so nobody gets stuck on a test theme.
  let current: Theme = asked && THEMES.includes(asked) ? asked : DEFAULT
  localStorage.removeItem(KEY)
  apply(current)

  // The switcher is a design aid: only with ?themes in the URL.
  if (!params.has('themes')) return
  const bar = document.createElement('div')
  bar.className = 'theme-switch'
  for (const theme of THEMES) {
    const button = document.createElement('button')
    button.textContent = theme[0].toUpperCase() + theme.slice(1)
    button.className = theme === current ? 'on' : ''
    button.onclick = () => {
      current = theme
      apply(theme)
      bar.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === button))
    }
    bar.appendChild(button)
  }
  document.body.appendChild(bar)
}
