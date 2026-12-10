import type { City } from './api'

export type Geo = { city: string | null; region: string | null; country: string | null; timezone: string | null }

const STORAGE_KEY = 'hot-takes:city'

function normalize(name: string): string {
  return name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]/g, '')
}

/** Ask the deployment where the visitor is. Missing or slow means "unknown". */
export async function lookupGeo(timeoutMs = 2500): Promise<Geo | null> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch('/api/geo', { signal: controller.signal, headers: { accept: 'application/json' } })
    if (!res.ok || !res.headers.get('content-type')?.includes('application/json')) return null
    return (await res.json()) as Geo
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Pick a city for a visitor who did not name one in the URL:
 * 1. the city they chose before on this device,
 * 2. the city their IP resolves to (by name),
 * 3. any city in the same timezone (IP first, then the browser's),
 * 4. the first city in the list.
 */
export function chooseCity(cities: City[], geo: Geo | null): City {
  const remembered = cities.find((c) => c.id === rememberedCity())
  if (remembered) return remembered

  if (geo?.city) {
    const wanted = normalize(geo.city)
    const byName = cities.find((c) => normalize(c.name) === wanted || c.id.replace(/-/g, '') === wanted)
    if (byName) return byName
  }

  const zones = [geo?.timezone, Intl.DateTimeFormat().resolvedOptions().timeZone].filter(Boolean) as string[]
  for (const zone of zones) {
    const byZone = cities.find((c) => c.timezone === zone)
    if (byZone) return byZone
  }

  return cities[0]
}

export function rememberedCity(): string | null {
  try { return localStorage.getItem(STORAGE_KEY) } catch { return null }
}

export function rememberCity(id: string): void {
  try { localStorage.setItem(STORAGE_KEY, id) } catch { /* private mode: nothing to do */ }
}
