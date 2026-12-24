import { sectionAt, type SectionView } from './sections'

/** Entre deux mesures, un écart plus grand est un saut, pas de la lecture. */
const MAX_STEP_SEC = 1
/** Part d'une section à avoir jouée pour pouvoir la juger. */
const MIN_SHARE = 0.5

/** Retient quelles sections ont été jouées quand le morceau défile en entier, sans boucle. */
export class SectionCoverage {
  private readonly playedSec = new Map<string, number>()
  private lastSec: number | null = null

  tick(sections: readonly SectionView[], currentSec: number): void {
    const step = this.lastSec === null ? 0 : currentSec - this.lastSec
    this.lastSec = currentSec
    if (step <= 0 || step > MAX_STEP_SEC) return
    const id = sectionAt(sections, currentSec)?.id
    if (id) this.playedSec.set(id, (this.playedSec.get(id) ?? 0) + step)
  }

  /** À appeler quand la lecture s'interrompt : la prochaine mesure repart de zéro. */
  interrupt(): void {
    this.lastSec = null
  }

  playedIds(sections: readonly SectionView[]): string[] {
    return sections
      .filter((s) => (this.playedSec.get(s.id) ?? 0) >= Math.max(0.5, (s.endSec - s.startSec) * MIN_SHARE))
      .map((s) => s.id)
  }
}
