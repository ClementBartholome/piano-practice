/** Une pause plus longue n'est plus du travail : le piano a sans doute été quitté. */
export const MAX_PAUSE_MS = 2 * 60_000
/** Écart anormal entre deux mesures : téléphone en veille ou onglet gelé. */
const MAX_TICK_MS = 5_000

/**
 * Mesure le temps de pratique : la lecture, plus les pauses courtes,
 * qui ne comptent qu'une fois la lecture reprise.
 */
export class PracticeClock {
  private activeMs = 0
  private pauseMs = 0
  private lastTick: number | null = null

  tick(now: number, isPlaying: boolean): void {
    const elapsed = this.lastTick === null ? 0 : now - this.lastTick
    this.lastTick = now
    if (!isPlaying || elapsed > MAX_TICK_MS) {
      if (this.activeMs > 0) this.pauseMs += elapsed
      return
    }
    if (this.pauseMs <= MAX_PAUSE_MS) this.activeMs += this.pauseMs
    this.pauseMs = 0
    this.activeMs += elapsed
  }

  get activeSec(): number {
    return Math.floor(this.activeMs / 1000)
  }
}
