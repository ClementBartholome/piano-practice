import { createPieceRepository, createSessionRepository, PracticeDatabase } from './database'

const db = new PracticeDatabase()

export const pieces = createPieceRepository(db)
export const sessions = createSessionRepository(db)

/** Demande au navigateur de ne pas effacer les données s'il manque de place. */
export function keepStorage(): void {
  navigator.storage?.persist?.().catch(() => {})
}
