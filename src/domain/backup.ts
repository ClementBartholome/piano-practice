import { NOTE_MAX_LENGTH, PIECE_COLORS, STATUS_LABELS, type Piece, type Section } from './piece'
import type { PracticeSession } from './practiceSession'

export const BACKUP_VERSION = 1

export interface Backup {
  app: 'piano-practice'
  version: number
  exportedAt: number
  pieces: Piece[]
  sessions: PracticeSession[]
}

export function createBackup(pieces: Piece[], sessions: PracticeSession[], now: number): Backup {
  return { app: 'piano-practice', version: BACKUP_VERSION, exportedAt: now, pieces, sessions }
}

/** Nom de fichier daté, à l'heure locale : « piano-practice-2026-03-09.json ». */
export function backupFileName(date: Date): string {
  const two = (n: number) => String(n).padStart(2, '0')
  return `piano-practice-${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}.json`
}

/**
 * Lit une sauvegarde et vérifie tout son contenu avant de la rendre : l'import remplace
 * les données existantes, un fichier abîmé ne doit donc jamais passer.
 * @throws Error avec un message à afficher tel quel.
 */
export function parseBackup(text: string): Backup {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error("Ce fichier n'est pas une sauvegarde de Piano Practice.")
  }
  if (!isRecord(data) || data.app !== 'piano-practice' || typeof data.version !== 'number') {
    throw new Error("Ce fichier n'est pas une sauvegarde de Piano Practice.")
  }
  if (data.version > BACKUP_VERSION) {
    throw new Error("Cette sauvegarde vient d'une version plus récente de l'app. Recharge la page, puis réessaie.")
  }
  const { pieces, sessions } = data
  if (
    !isTime(data.exportedAt) ||
    !Array.isArray(pieces) || !pieces.every(isPiece) || !hasUniqueIds(pieces) ||
    !Array.isArray(sessions) || !sessions.every(isSession) || !hasUniqueIds(sessions)
  ) {
    throw new Error("Cette sauvegarde est abîmée. Rien n'a été changé.")
  }
  return createBackup(pieces, sessions, data.exportedAt)
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)
const isText = (v: unknown): v is string => typeof v === 'string'
const isId = (v: unknown): v is string => isText(v) && v !== ''
const isPositive = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0
/** Limite des dates en JavaScript : au-delà, l'affichage planterait. */
const isTime = (v: unknown): v is number => isPositive(v) && v <= 8.64e15
const hasUniqueIds = (items: { id: string }[]) => new Set(items.map((i) => i.id)).size === items.length

function isSection(v: unknown): v is Section {
  return (
    isRecord(v) && isId(v.id) && isText(v.name) && isPositive(v.startSec) &&
    isText(v.status) && Object.hasOwn(STATUS_LABELS, v.status) &&
    isPositive(v.rate) && v.rate > 0 && typeof v.progressive === 'boolean'
  )
}

function isPiece(v: unknown): v is Piece {
  return (
    isRecord(v) && isId(v.id) && isText(v.videoId) && /^[\w-]{11}$/.test(v.videoId) &&
    isText(v.title) && isText(v.source) && isText(v.channel) &&
    (PIECE_COLORS as readonly unknown[]).includes(v.color) &&
    isPositive(v.durationSec) && isPositive(v.leadInSec) &&
    (v.lastSectionId === null || isText(v.lastSectionId)) &&
    isTime(v.createdAt) && isTime(v.updatedAt) &&
    (v.lastPracticedAt === null || isTime(v.lastPracticedAt)) &&
    (v.learnedAt === undefined || v.learnedAt === null || isTime(v.learnedAt)) &&
    (v.note === undefined || (isText(v.note) && v.note.length <= NOTE_MAX_LENGTH)) &&
    Array.isArray(v.sections) && v.sections.every(isSection) && hasUniqueIds(v.sections) &&
    // Même règle que la découpe : la première section commence à 0, les autres se suivent.
    v.sections[0]?.startSec === 0 &&
    v.sections.every((s, i, all) => i === 0 || s.startSec > all[i - 1].startSec)
  )
}

function isSession(v: unknown): v is PracticeSession {
  return (
    isRecord(v) && isId(v.id) && isId(v.pieceId) && isTime(v.startedAt) && isPositive(v.activeSec) &&
    isRecord(v.turns) && Object.values(v.turns).every(isPositive)
  )
}
