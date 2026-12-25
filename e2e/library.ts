import type { Page } from '@playwright/test'
import { PIECE_COLORS, type Piece, type Section, type SectionStatus } from '../src/domain/piece'
import type { PracticeSession } from '../src/domain/practiceSession'

const DAY_MS = 86_400_000
const STATUSES: Record<string, SectionStatus> = { m: 'mastered', l: 'learning', t: 'todo' }

/** Titre, œuvre, jours depuis la dernière fois (`null` : jamais), avancement de chaque section. */
const PIECES: [string, string, number | null, string][] = [
  ['To Zanarkand', 'Final Fantasy X', 1, 'mmllt'],
  ['Clair de lune', 'Claude Debussy', 4, 'mlttt'],
  ["Tifa's Theme", 'Final Fantasy VII Remake', 9, 'mmm'],
  ["Comptine d'un autre été", 'Yann Tiersen', 20, 'mmmm'],
  ['River Flows in You', 'Yiruma', 45, 'mlt'],
  ["Aerith's Theme", 'Final Fantasy VII', 75, 'mmmmm'],
  ["Une barque sur l'océan", 'Maurice Ravel', 100, 'ltttt'],
  ['Merry-Go-Round of Life', 'Le Château ambulant', 130, 'mmmmmm'],
  ['Gymnopédie n° 1', 'Erik Satie', 190, 'mmm'],
  ["Zelda's Lullaby", 'Ocarina of Time', 240, 'mm'],
  ['Für Elise', 'Ludwig van Beethoven', 300, 'mml'],
  ['Nuvole Bianche', 'Ludovico Einaudi', 370, 'mmmmm'],
  ["One Summer's Day", 'Le Voyage de Chihiro', 420, 'mmm'],
  ['Song of Storms', 'Ocarina of Time', 500, 'mm'],
  ['Prélude en do', 'Jean-Sébastien Bach', null, 't'],
]

export function section(id: string, startSec: number, change: Partial<Section> = {}): Section {
  return { id, name: '', startSec, status: 'todo', rate: 1, progressive: false, ...change }
}

/** Identifiants : `p0`, `p1`… pour les morceaux, `p0s0`, `p0s1`… pour leurs sections. */
export function fakeLibrary(): { pieces: Piece[]; sessions: PracticeSession[] } {
  const now = Date.now()
  const pieces = PIECES.map(([title, source, daysAgo, statuses], i): Piece => {
    const sections = [...statuses].map((s, n) => section(`p${i}s${n}`, n * 30, { status: STATUSES[s]! }))
    return {
      id: `p${i}`, videoId: 'DOCJWYCdtU4', title, source, channel: 'Chaîne',
      color: PIECE_COLORS[i % PIECE_COLORS.length]!,
      durationSec: sections.length * 30, sections, leadInSec: 2,
      lastSectionId: daysAgo === null ? null : sections.at(-1)!.id,
      createdAt: now - 600 * DAY_MS, updatedAt: now,
      lastPracticedAt: daysAgo === null ? null : now - daysAgo * DAY_MS,
    }
  })
  const sessions = pieces.filter((p) => p.lastPracticedAt !== null).map((p): PracticeSession => ({
    id: `session-${p.id}`, pieceId: p.id, startedAt: p.lastPracticedAt!, activeSec: 600, turns: { [p.sections[0]!.id]: 4 },
  }))
  return { pieces, sessions }
}

/** Remplace le contenu de la base, créée par une première ouverture de l'app, puis recharge. */
export async function fill(page: Page, data: { pieces: Piece[]; sessions: PracticeSession[] }): Promise<void> {
  await page.goto('/')
  await page.locator('.current').waitFor()
  await page.evaluate(
    ({ pieces, sessions }) =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open('piano-practice')
        request.onerror = () => reject(request.error)
        request.onsuccess = () => {
          const db = request.result
          const tx = db.transaction(['pieces', 'sessions'], 'readwrite')
          for (const [name, rows] of [['pieces', pieces], ['sessions', sessions]] as const) {
            tx.objectStore(name).clear()
            for (const row of rows) tx.objectStore(name).put(row)
          }
          tx.onerror = () => reject(tx.error)
          tx.oncomplete = () => (db.close(), resolve())
        }
      }),
    data,
  )
  await page.reload()
  await page.locator('.current').waitFor()
}

export async function readPiece(page: Page, id: string): Promise<Piece> {
  return page.evaluate(
    (id) =>
      new Promise<Piece>((resolve, reject) => {
        const request = indexedDB.open('piano-practice')
        request.onerror = () => reject(request.error)
        request.onsuccess = () => {
          const get = request.result.transaction('pieces').objectStore('pieces').get(id)
          get.onerror = () => reject(get.error)
          get.onsuccess = () => (request.result.close(), resolve(get.result as Piece))
        }
      }),
    id,
  )
}
