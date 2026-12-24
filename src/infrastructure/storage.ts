import { createBackupRepository, createPieceRepository, createSessionRepository, PracticeDatabase } from './database'

const db = new PracticeDatabase()

export const pieces = createPieceRepository(db)
export const sessions = createSessionRepository(db)
export const backups = createBackupRepository(db)

const LAST_EXPORT_KEY = 'piano-practice:last-export'

/** Date du dernier export depuis cet appareil. */
export function readLastExport(): number | null {
  return Number(localStorage.getItem(LAST_EXPORT_KEY)) || null
}

export function rememberExport(timestamp: number): void {
  localStorage.setItem(LAST_EXPORT_KEY, String(timestamp))
}

/** Demande au navigateur de ne pas effacer les données s'il manque de place. */
export function keepStorage(): void {
  navigator.storage?.persist?.().catch(() => {})
}
