import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { PieceRepository, SessionRepository } from '../domain/repositories'
import { createPieceRepository, createSessionRepository, PracticeDatabase } from './database'
import { convertPrototypeSections } from './starterPieces'

describe('stockage', () => {
  let db: PracticeDatabase
  let pieces: PieceRepository
  let sessions: SessionRepository

  beforeEach(() => {
    db = new PracticeDatabase(`test-${Math.random()}`)
    pieces = createPieceRepository(db)
    sessions = createSessionRepository(db)
  })
  afterEach(() => db.delete())

  it('propose deux morceaux de départ, découpables', async () => {
    const list = await pieces.list()
    expect(list.map((p) => p.title)).toEqual(['To Zanarkand', "Tifa's Theme"])
    expect(list[0]!.sections).toHaveLength(1)
  })

  it('place en tête le dernier morceau travaillé', async () => {
    const tifa = (await pieces.list())[1]!
    await pieces.save({ ...tifa, lastPracticedAt: Date.now() + 1000 })
    expect((await pieces.list())[0]!.id).toBe(tifa.id)
  })

  it('supprime les séances avec le morceau', async () => {
    const [first, second] = await pieces.list()
    const session = { startedAt: 5, activeSec: 1, turns: {} }
    await sessions.save({ ...session, id: '1', pieceId: first!.id })
    await sessions.save({ ...session, id: '2', pieceId: second!.id })
    await pieces.remove(first!.id)
    expect(await pieces.get(first!.id)).toBeUndefined()
    expect((await sessions.listSince(0)).map((s) => s.id)).toEqual(['2'])
  })
})

it('convertit les sections du prototype en découpe continue', () => {
  const converted = convertPrototypeSections([
    { name: 'Refrain', startSec: 40, endSec: 60 },
    { name: 'Section 1', startSec: 10, endSec: 39.5 },
  ])
  expect(converted.map((s) => [s.startSec, s.name])).toEqual([[0, ''], [10, ''], [40, 'Refrain'], [60, '']])
})
