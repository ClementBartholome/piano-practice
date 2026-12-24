export type PieceColor = 'bleu' | 'jaune' | 'vert' | 'rose' | 'lilas'
export const PIECE_COLORS: readonly PieceColor[] = ['bleu', 'jaune', 'vert', 'rose', 'lilas']

export type SectionStatus = 'todo' | 'learning' | 'mastered'
export const STATUS_LABELS: Record<SectionStatus, string> = {
  todo: 'À apprendre',
  learning: 'En cours',
  mastered: 'Maîtrisée',
}

/**
 * Une section n'enregistre que son début : elle s'arrête là où commence la suivante.
 * Il ne peut donc exister ni trou ni chevauchement.
 */
export interface Section {
  id: string
  name: string
  startSec: number
  status: SectionStatus
  /** Vitesse choisie, ou vitesse de départ si `progressive`. */
  rate: number
  progressive: boolean
}

export interface Piece {
  id: string
  videoId: string
  title: string
  /** Œuvre ou compositeur. */
  source: string
  channel: string
  color: PieceColor
  durationSec: number
  /** Triées par début ; la première commence toujours à 0. */
  sections: readonly Section[]
  leadInSec: number
  lastSectionId: string | null
  createdAt: number
  updatedAt: number
  lastPracticedAt: number | null
  /** Première fois que tout a été maîtrisé. Absent : jamais ; `null` : à une date inconnue. */
  learnedAt?: number | null
  /** Pense-bête libre. Absente plutôt que vide. */
  note?: string
}

export const NOTE_MAX_LENGTH = 500

/** Une note faite d'espaces revient à ne pas en avoir. */
export function cleanNote(text: string): string | undefined {
  return text.trim().slice(0, NOTE_MAX_LENGTH) || undefined
}

export function newSection(id: string, startSec: number, from?: Section): Section {
  return {
    id,
    name: '',
    startSec,
    status: from?.status ?? 'todo',
    rate: from?.rate ?? 1,
    progressive: from?.progressive ?? false,
  }
}
