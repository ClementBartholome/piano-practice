import type { Piece, Section } from './piece'

/** Une étape de la découpe à laquelle revenir. */
export interface CutStep extends Pick<Piece, 'sections' | 'lastSectionId'> {
  /** Section choisie à ce moment-là. */
  activeId: string | null
}

/**
 * Revient à la découpe de `step`. Renommer n'est pas une étape : les sections qui
 * existent encore gardent donc leur nom actuel.
 */
export function restoreCut(step: CutStep, current: readonly Section[]): Section[] {
  const names = new Map(current.map((s) => [s.id, s.name]))
  return step.sections.map((s) => ({ ...s, name: names.get(s.id) ?? s.name }))
}
