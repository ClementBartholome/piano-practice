import type { Section } from '../domain/section'

// PROVISOIRE : remplacé par un PieceRepository (Dexie / IndexedDB) à l'étape 4.
const key = (videoId: string) => `piano-practice:sections:${videoId}`

export function loadSections(videoId: string): Section[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(key(videoId)) ?? '[]')
    return Array.isArray(parsed) ? (parsed as Section[]) : []
  } catch {
    return []
  }
}

export function saveSections(videoId: string, sections: readonly Section[]): void {
  try {
    localStorage.setItem(key(videoId), JSON.stringify(sections))
  } catch {
    // Stockage plein ou bloqué : les sections restent utilisables jusqu'au rechargement.
  }
}
