import type { Backup } from './backup'
import type { Piece } from './piece'
import type { PracticeSession } from './practiceSession'

export interface PieceRepository {
  /** Du plus récemment travaillé au plus ancien. */
  list(): Promise<Piece[]>
  get(id: string): Promise<Piece | undefined>
  save(piece: Piece): Promise<void>
  /** Supprime aussi les séances du morceau. */
  remove(id: string): Promise<void>
}

export interface SessionRepository {
  save(session: PracticeSession): Promise<void>
  listByPiece(pieceId: string): Promise<PracticeSession[]>
  listSince(timestamp: number): Promise<PracticeSession[]>
}

export interface BackupRepository {
  export(): Promise<Backup>
  /** Remplace tous les morceaux et toutes les séances, ou ne change rien en cas d'échec. */
  restore(backup: Backup): Promise<void>
}
