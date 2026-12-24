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
