import { daysBetween } from './format'
import type { Piece, Section, SectionStatus } from './piece'
import { sectionLetter } from './sections'

/** Au-delà, on suppose qu'un morceau s'est un peu perdu, même s'il était maîtrisé. */
export const STALE_DAYS = 30

export type Shelf = 'current' | 'review' | 'learned' | 'paused'
/** Dans l'ordre d'affichage. */
export const SHELF_LABELS: Record<Shelf, string> = {
  current: 'En cours',
  review: 'À revoir',
  learned: 'Appris',
  paused: 'Mis de côté',
}

export const isLearned = (piece: Pick<Piece, 'sections'>) => piece.sections.every((s) => s.status === 'mastered')

const isStale = (piece: Piece, now: number) =>
  daysBetween(piece.lastPracticedAt ?? piece.createdAt, now) > STALE_DAYS

/** Le rangement se déduit de l'avancement et de la dernière séance : rien à classer à la main. */
export function shelfOf(piece: Piece, now: number): Shelf {
  if (isLearned(piece)) return isStale(piece, now) ? 'review' : 'learned'
  return isStale(piece, now) ? 'paused' : 'current'
}

/**
 * Répartit des morceaux triés du plus récent au plus ancien, sans rayon vide.
 * « À revoir » commence par le plus ancien : c'est lui qui risque le plus d'être oublié.
 */
export function shelve(pieces: readonly Piece[], now: number): { shelf: Shelf; pieces: Piece[] }[] {
  return (Object.keys(SHELF_LABELS) as Shelf[])
    .map((shelf) => {
      const found = pieces.filter((p) => shelfOf(p, now) === shelf)
      return { shelf, pieces: shelf === 'review' ? found.reverse() : found }
    })
    .filter(({ pieces }) => pieces.length > 0)
}

/** Vieux morceau dont une partie au moins était sue : mieux vaut le rejouer en entier avant de le retravailler. */
export function needsRefresh(piece: Piece, now: number): boolean {
  return (
    piece.lastPracticedAt !== null && piece.sections.length > 1 && isStale(piece, now) &&
    piece.sections.some((s) => s.status === 'mastered')
  )
}

/** La dernière section travaillée ou, si elle est maîtrisée, la prochaine qui ne l'est pas. */
export function resumeSection(piece: Pick<Piece, 'sections' | 'lastSectionId'>): Section {
  const { sections, lastSectionId } = piece
  const last = Math.max(0, sections.findIndex((s) => s.id === lastSectionId))
  const fromLast = [...sections.slice(last), ...sections.slice(0, last)]
  return fromLast.find((s) => s.status !== 'mastered') ?? sections[last]!
}

export function resumeLabel(piece: Piece): string {
  if (!piece.lastSectionId && !piece.lastPracticedAt) return 'Commencer'
  if (piece.sections.length === 1) return 'Reprendre'
  return `Reprendre à la section ${sectionLetter(piece.sections.indexOf(resumeSection(piece)))}`
}

/** Ce que lance le gros bouton d'un morceau : la remise en route en entier, ou la reprise d'une section. */
export function mainAction(piece: Piece, now: number): { label: string; wholePiece: boolean } {
  return needsRefresh(piece, now)
    ? { label: 'Remise en route', wholePiece: true }
    : { label: resumeLabel(piece), wholePiece: false }
}

/**
 * Change l'avancement, et retient la date à laquelle le morceau a été su en entier pour la première fois.
 * Jamais joué dans l'app, il était su avant : la date reste inconnue.
 */
export function withStatuses(
  piece: Piece,
  statuses: Readonly<Record<string, SectionStatus>>,
  now: number,
): Pick<Piece, 'sections' | 'learnedAt'> {
  const sections = piece.sections.map((s) => ({ ...s, status: statuses[s.id] ?? s.status }))
  if (piece.learnedAt !== undefined) return { sections, learnedAt: piece.learnedAt }
  if (isLearned(piece)) return { sections, learnedAt: null }
  return isLearned({ sections }) ? { sections, learnedAt: piece.lastPracticedAt && now } : { sections }
}

/** Sans accents, majuscules ni ponctuation : « L'été » et « l ete » se valent. */
const normalize = (text: string) =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

/**
 * Chaque mot cherché doit commencer un mot du titre ou de l'œuvre, dans n'importe quel ordre.
 * « Tifa's » compte comme « tifa », « s » et « tifas » : au clavier, on saute souvent l'apostrophe.
 */
export function matchesSearch(piece: Pick<Piece, 'title' | 'source'>, query: string): boolean {
  const text = `${piece.title} ${piece.source}`
  const words = `${normalize(text)} ${normalize(text.replace(/['’]/g, ''))}`.split(' ')
  return normalize(query).split(' ').every((part) => words.some((w) => w.startsWith(part)))
}
