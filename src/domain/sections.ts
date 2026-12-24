import { newSection, type Section } from './piece'

export const MIN_SECTION_SEC = 1

/** Section enrichie de ce qui se déduit de sa place dans le morceau. */
export interface SectionView extends Section {
  index: number
  letter: string
  endSec: number
  /** « B Thème », « Section B » sans nom, ou « Morceau entier » sans découpe. */
  label: string
}

/** A…Z, puis AA, AB… */
export function sectionLetter(index: number): string {
  const last = String.fromCharCode(65 + (index % 26))
  return index < 26 ? last : sectionLetter(Math.floor(index / 26) - 1) + last
}

export function describeSections(sections: readonly Section[], durationSec: number): SectionView[] {
  return sections.map((section, index) => {
    const letter = sectionLetter(index)
    return {
      ...section,
      index,
      letter,
      endSec: sections[index + 1]?.startSec ?? Math.max(durationSec, section.startSec),
      label: labelOf(section, letter, sections.length === 1),
    }
  })
}

function labelOf(section: Section, letter: string, isAlone: boolean): string {
  if (section.name) return `${letter} ${section.name}`
  return isAlone ? 'Morceau entier' : `Section ${letter}`
}

export function sectionAt<T extends Section>(sections: readonly T[], seconds: number): T | undefined {
  return sections.findLast((s) => s.startSec <= seconds) ?? sections[0]
}

export function canCutAt(sections: readonly Section[], durationSec: number, seconds: number): boolean {
  return (
    seconds >= MIN_SECTION_SEC &&
    seconds <= durationSec - MIN_SECTION_SEC &&
    sections.every((s) => Math.abs(s.startSec - seconds) >= MIN_SECTION_SEC)
  )
}

/** Coupe en deux la section en cours ; la nouvelle hérite de ses réglages. */
export function cutAt(sections: readonly Section[], seconds: number, id: string): Section[] {
  const added = newSection(id, seconds, sectionAt(sections, seconds))
  return [...sections, added].sort((a, b) => a.startSec - b.startSec)
}

/**
 * Rattache une section à la précédente. La première n'en a pas : rien ne change.
 * Deux avancements différents donnent « en cours » : l'ensemble n'est ni su, ni à commencer.
 */
export function mergeWithPrevious(sections: readonly Section[], id: string): Section[] {
  const index = sections.findIndex((s) => s.id === id)
  if (index <= 0) return [...sections]
  const previous = sections[index - 1]!
  const status = previous.status === sections[index]!.status ? previous.status : 'learning'
  return patchSection(sections, previous.id, { status }).filter((s) => s.id !== id)
}

/** Déplace le début d'une section, sans écraser ses voisines. Le début du morceau est fixe. */
export function moveStart(
  sections: readonly Section[],
  id: string,
  deltaSec: number,
  durationSec: number,
): Section[] {
  const index = sections.findIndex((s) => s.id === id)
  if (index <= 0) return [...sections]
  const min = sections[index - 1]!.startSec + MIN_SECTION_SEC
  const max = (sections[index + 1]?.startSec ?? durationSec) - MIN_SECTION_SEC
  const startSec = Math.min(max, Math.max(min, sections[index]!.startSec + deltaSec))
  return patchSection(sections, id, { startSec })
}

export function patchSection(
  sections: readonly Section[],
  id: string,
  patch: Partial<Omit<Section, 'id'>>,
): Section[] {
  return sections.map((s) => (s.id === id ? { ...s, ...patch } : s))
}
