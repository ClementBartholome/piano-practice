import Dexie, { type Table } from 'dexie'
import { createBackup } from '../domain/backup'
import type { Piece } from '../domain/piece'
import type { PracticeSession } from '../domain/practiceSession'
import type { BackupRepository, PieceRepository, SessionRepository } from '../domain/repositories'
import { starterPieces } from './starterPieces'

export class PracticeDatabase extends Dexie {
  pieces!: Table<Piece, string>
  sessions!: Table<PracticeSession, string>

  constructor(name = 'piano-practice') {
    super(name)
    this.version(1).stores({ pieces: 'id', sessions: 'id, pieceId, startedAt' })
    // Uniquement à la toute première ouverture sur cet appareil.
    this.on('populate', (tx) => {
      tx.table<Piece>('pieces').bulkAdd(starterPieces())
    })
  }
}

export function createPieceRepository(db: PracticeDatabase): PieceRepository {
  const recency = (p: Piece) => p.lastPracticedAt ?? p.createdAt
  return {
    list: async () => (await db.pieces.toArray()).sort((a, b) => recency(b) - recency(a)),
    get: (id) => db.pieces.get(id),
    save: async (piece) => void (await db.pieces.put({ ...piece, updatedAt: Date.now() })),
    remove: (id) =>
      db.transaction('rw', db.pieces, db.sessions, async () => {
        await db.sessions.where('pieceId').equals(id).delete()
        await db.pieces.delete(id)
      }),
  }
}

export function createSessionRepository(db: PracticeDatabase): SessionRepository {
  return {
    save: async (session) => void (await db.sessions.put(session)),
    listByPiece: (pieceId) => db.sessions.where('pieceId').equals(pieceId).toArray(),
    listSince: (timestamp) => db.sessions.where('startedAt').aboveOrEqual(timestamp).toArray(),
  }
}

export function createBackupRepository(db: PracticeDatabase): BackupRepository {
  return {
    export: () =>
      db.transaction('r', db.pieces, db.sessions, async () =>
        createBackup(await db.pieces.toArray(), await db.sessions.toArray(), Date.now()),
      ),
    restore: ({ pieces, sessions }) =>
      db.transaction('rw', db.pieces, db.sessions, async () => {
        await db.pieces.clear()
        await db.sessions.clear()
        await db.pieces.bulkAdd(pieces)
        await db.sessions.bulkAdd(sessions)
      }),
  }
}
