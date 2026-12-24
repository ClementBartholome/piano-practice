export interface Section {
  id: string
  name: string
  startSec: number
  endSec: number
}

export const MIN_SECTION_SEC = 1

export function sortSections(sections: readonly Section[]): Section[] {
  return [...sections].sort((a, b) => a.startSec - b.startSec)
}

/** Section qui commence après `fromSec`, ou la première si on est au bout. */
export function nextSectionAfter(sections: readonly Section[], fromSec: number): Section | null {
  const sorted = sortSections(sections)
  return sorted.find((s) => s.startSec > fromSec) ?? sorted[0] ?? null
}

/** Déplace une borne sans sortir de la vidéo ni passer sous la durée minimale. */
export function nudgeBound(
  section: Section,
  bound: 'start' | 'end',
  deltaSec: number,
  durationSec: number,
): Section {
  if (bound === 'start') {
    const max = section.endSec - MIN_SECTION_SEC
    return { ...section, startSec: Math.min(max, Math.max(0, section.startSec + deltaSec)) }
  }
  const min = section.startSec + MIN_SECTION_SEC
  return { ...section, endSec: Math.max(min, Math.min(durationSec, section.endSec + deltaSec)) }
}
