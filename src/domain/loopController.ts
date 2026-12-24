import type { VideoPlayer } from './videoPlayer'

/** Au-delà de ce délai, on considère que le saut demandé n'a pas abouti. */
const SEEK_TIMEOUT_MS = 1500

export interface LoopRange {
  startSec: number
  endSec: number
}

/**
 * Rejoue un passage en boucle, avec un élan avant son début.
 * Ne connaît ni YouTube ni Vue : on l'alimente avec la position courante via `tick`.
 */
export class LoopController {
  range: LoopRange | null = null
  leadInSec = 2

  private seekStartedAt: number | null = null
  private readonly player: Pick<VideoPlayer, 'seekTo'>
  private readonly onTurn: () => void
  private readonly now: () => number

  constructor(
    player: Pick<VideoPlayer, 'seekTo'>,
    onTurn: () => void = () => {},
    now: () => number = () => performance.now(),
  ) {
    this.player = player
    this.onTurn = onTurn
    this.now = now
  }

  /** Revient au début du passage, moins l'élan. */
  replay(): void {
    if (this.range) this.jump(this.entrySec)
  }

  /** Avance ou recule sans jamais sortir de la boucle. */
  skip(currentSec: number, deltaSec: number): void {
    if (!this.range) return
    const target = currentSec + deltaSec
    this.jump(target >= this.range.endSec ? this.entrySec : Math.max(this.entrySec, target))
  }

  tick(currentSec: number): void {
    if (!this.range) return
    const pastEnd = currentSec >= this.range.endSec

    // Juste après un saut, le lecteur peut encore annoncer l'ancienne position :
    // sans cette attente, on relancerait un saut à chaque tick.
    if (this.seekStartedAt !== null) {
      if (pastEnd) {
        if (this.now() - this.seekStartedAt > SEEK_TIMEOUT_MS) this.replay()
        return
      }
      this.seekStartedAt = null
    }

    if (pastEnd) this.completeTurn()
  }

  completeTurn(): void {
    this.onTurn()
    this.replay()
  }

  get entrySec(): number {
    return this.range ? Math.max(0, this.range.startSec - this.leadInSec) : 0
  }

  private jump(seconds: number): void {
    this.player.seekTo(seconds)
    this.seekStartedAt = this.now()
  }
}
