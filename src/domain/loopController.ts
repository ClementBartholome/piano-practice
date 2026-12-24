import type { Section } from './section'
import type { VideoPlayer } from './videoPlayer'

/** Au-delà de ce délai, on considère que le saut demandé n'a pas abouti. */
const SEEK_TIMEOUT_MS = 1500

/**
 * Rejoue une section en boucle, avec un élan avant son début.
 * Ne connaît ni YouTube ni Vue : on l'alimente avec la position courante via `tick`.
 */
export class LoopController {
  section: Section | null = null
  enabled = true
  leadInSec = 2

  private seekStartedAt: number | null = null
  private readonly player: Pick<VideoPlayer, 'seekTo'>
  private readonly now: () => number

  constructor(player: Pick<VideoPlayer, 'seekTo'>, now: () => number = () => performance.now()) {
    this.player = player
    this.now = now
  }

  /** Revient au début de la section, moins l'élan. */
  replay(): void {
    if (!this.section) return
    this.player.seekTo(this.entryPoint(this.section))
    this.seekStartedAt = this.now()
  }

  tick(currentSec: number): void {
    if (!this.section || !this.enabled) return
    const pastEnd = currentSec >= this.section.endSec

    // Juste après un saut, le lecteur peut encore annoncer l'ancienne position :
    // sans cette attente, on relancerait un saut à chaque tick.
    if (this.seekStartedAt !== null) {
      const timedOut = this.now() - this.seekStartedAt > SEEK_TIMEOUT_MS
      if (pastEnd && !timedOut) return
      this.seekStartedAt = null
    }

    if (pastEnd) this.replay()
  }

  /** Vrai si la position fait partie de la boucle, élan compris. */
  contains(seconds: number): boolean {
    if (!this.section) return false
    return seconds >= this.entryPoint(this.section) && seconds < this.section.endSec
  }

  private entryPoint(section: Section): number {
    return Math.max(0, section.startSec - this.leadInSec)
  }
}
