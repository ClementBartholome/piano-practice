export const TURNS_PER_STEP = 3
export const TARGET_RATE = 1

/** Vitesse après `turns` tours : un cran de plus tous les 3 tours, jusqu'à la vitesse réelle. */
export function progressiveRate(startRate: number, turns: number, available: readonly number[]): number {
  if (startRate >= TARGET_RATE) return startRate
  const ladder = available.filter((r) => r >= startRate && r <= TARGET_RATE).sort((a, b) => a - b)
  const step = Math.floor(turns / TURNS_PER_STEP)
  return ladder[Math.min(step, ladder.length - 1)] ?? startRate
}

export function formatRate(rate: number): string {
  return `${String(rate).replace('.', ',')}×`
}
