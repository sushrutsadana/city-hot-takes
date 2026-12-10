import type { City } from '../lib/api'

type Props = { cities: City[]; prompts: Record<string, string> }

export function CityPicker({ cities, prompts }: Props) {
  return (
    <>
      <p className="lede">
        One debate a day in every city, new at noon local time. Pick your city, vote, defend your pick, and
        privately swap handles with people you clicked with.
      </p>
      <ul className="cities">
        {cities.map((c) => (
          <li key={c.id}>
            <a className="city" href={`/${c.id}`}>
              <span className="city-name">{c.name}</span>
              <span className="city-prompt">{prompts[c.id] ?? 'First question drops at noon'}</span>
            </a>
          </li>
        ))}
      </ul>
    </>
  )
}
