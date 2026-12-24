export type PlaybackState = 'idle' | 'playing' | 'paused' | 'buffering' | 'ended'

/** Ce que l'application attend d'un lecteur, quel que soit le fournisseur. */
export interface VideoPlayer {
  play(): void
  pause(): void
  seekTo(seconds: number): void
  getCurrentTime(): number
  getDuration(): number
  getTitle(): string
  getChannel(): string
  getAvailableRates(): number[]
  setRate(rate: number): void
  destroy(): void
}
