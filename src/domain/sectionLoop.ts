import type { LoopRange } from './loopController'
import type { Section } from './piece'
import type { SectionView } from './sections'

/**
 * Sections jouées en boucle : la première, et celles qu'on enchaîne derrière elle.
 * On retient un nombre, pas des identifiants : la boucle ne peut pas viser une section disparue.
 */
export function loopedSections<T extends Section>(sections: readonly T[], firstId: string | null, count: number): T[] {
  const first = sections.findIndex((s) => s.id === firstId)
  return first < 0 ? [] : sections.slice(first, first + Math.max(1, count))
}

/** Du début de la première à la fin de la dernière, sans dépasser `limitSec`. */
export function rangeOf(loop: readonly SectionView[], limitSec: number): LoopRange | null {
  const first = loop[0]
  return first ? { startSec: first.startSec, endSec: Math.min(loop.at(-1)!.endSec, limitSec) } : null
}

/** Un enchaînement se joue au rythme de sa section la plus difficile. */
export function slowestRate(loop: readonly Section[]): number {
  return Math.min(...loop.map((s) => s.rate))
}

/** « B Thème » pour une section, « B à D » pour un enchaînement. */
export function loopLabel(loop: readonly SectionView[]): string | null {
  const first = loop[0]
  if (!first) return null
  return loop.length === 1 ? first.label : `${first.letter} à ${loop.at(-1)!.letter}`
}

/** Un tour complet compte pour chaque section de la boucle. */
export function addTurn(turns: Readonly<Record<string, number>>, loop: readonly Section[]): Record<string, number> {
  return { ...turns, ...Object.fromEntries(loop.map((s) => [s.id, (turns[s.id] ?? 0) + 1])) }
}
