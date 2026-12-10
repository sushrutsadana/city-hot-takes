/** A little local colour per city: a tagline and an accent. Falls back to the house style. */
export type Flavor = { tagline: string; accent?: string; starters?: string[] }

const FLAVOR: Record<string, Flavor> = {
  toronto: {
    tagline: 'The 6ix picks a side, every day at noon.',
    accent: '#DA291C', // TTC red
    starters: ['Not to be dramatic, but ', 'As a Line 1 survivor, ', 'Hot take from the east end: '],
  },
  montreal: { tagline: 'Un débat par jour, à midi.', accent: '#C8102E' },
  vancouver: { tagline: 'Rain or shine, one argument a day.', accent: '#00843D' },
  'new-york': { tagline: 'Five boroughs, one fight a day.', accent: '#0039A6' },
  'san-francisco': { tagline: 'One hill to die on, daily.', accent: '#E8541E' },
  london: { tagline: 'One row a day, kicks off at noon.', accent: '#DC241F' },
}

export function flavorFor(cityId: string | null | undefined): Flavor {
  return (cityId && FLAVOR[cityId]) || { tagline: 'One local debate a day, new at noon.' }
}

export function flavorStyle(cityId: string | null | undefined): React.CSSProperties | undefined {
  const accent = flavorFor(cityId).accent
  return accent ? ({ '--primary': accent } as React.CSSProperties) : undefined
}
