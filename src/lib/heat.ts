/** Five-step heat scale from DESIGN.md: answers get hotter down the list. */
const HEAT = ['#FFD23F', '#FFA41B', '#FF6B1A', '#F0361D', '#B5121B']

function step(index: number, count: number): number {
  if (count <= 1) return 0
  return Math.round((index * (HEAT.length - 1)) / (count - 1))
}

export function heatColor(index: number, count: number): string {
  return HEAT[step(index, count)]
}

/** Near-black text on yellow-to-red; off-white only on the deepest chili. */
export function heatInk(index: number, count: number): string {
  return step(index, count) === HEAT.length - 1 ? '#FFF4EA' : '#140A05'
}

export function heatStyle(index: number, count: number): React.CSSProperties {
  return { '--heat': heatColor(index, count), '--heat-ink': heatInk(index, count) } as React.CSSProperties
}
