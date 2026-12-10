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
  const stored = localStorage.getItem(KEY) as Theme | null
  let current: Theme = asked && THEMES.includes(asked) ? asked : stored && THEMES.includes(stored) ? stored : DEFAULT
  if (asked && THEMES.includes(asked)) localStorage.setItem(KEY, asked)
  apply(current)

  // The switcher is a design aid: only on localhost or with ?themes in the URL.
  const local = ['localhost', '127.0.0.1'].includes(window.location.hostname) || /^192\.168\./.test(window.location.hostname)
  if (!local && !params.has('themes')) return
  const bar = document.createElement('div')
  bar.className = 'theme-switch'
  for (const theme of THEMES) {
    const button = document.createElement('button')
    button.textContent = theme[0].toUpperCase() + theme.slice(1)
    button.className = theme === current ? 'on' : ''
    button.onclick = () => {
      current = theme
      localStorage.setItem(KEY, theme)
      apply(theme)
      bar.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === button))
    }
    bar.appendChild(button)
  }
  document.body.appendChild(bar)
}
