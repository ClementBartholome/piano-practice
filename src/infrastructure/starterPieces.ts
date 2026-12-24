import { newSection, type Piece, type Section } from '../domain/piece'
import { MIN_SECTION_SEC } from '../domain/sections'
import { createId } from './createId'

const STARTERS = [
  {
    videoId: 'DOCJWYCdtU4', title: 'To Zanarkand', source: 'Final Fantasy X',
    channel: 'TutorialsByHugo', color: 'bleu', durationSec: 185,
  },
  {
    videoId: '43Qx8wuQh-Y', title: "Tifa's Theme", source: 'Final Fantasy VII Remake',
    channel: 'vanerien', color: 'jaune', durationSec: 256,
  },
] as const

export function starterPieces(): Piece[] {
  const now = Date.now()
  return STARTERS.map((starter, index) => ({
    ...starter,
    id: createId(),
    sections: prototypeSections(starter.videoId),
    leadInSec: 2,
    lastSectionId: null,
    createdAt: now - index,
    updatedAt: now,
    lastPracticedAt: null,
  }))
}

interface PrototypeSection {
  name: string
  startSec: number
  endSec: number
}

/** Reprend les sections marquées dans le prototype, qui pouvaient laisser des trous. */
function prototypeSections(videoId: string): Section[] {
  return convertPrototypeSections(readPrototype(videoId))
}

export function convertPrototypeSections(old: readonly PrototypeSection[]): Section[] {
  const sections = [newSection(createId(), 0)]
  const add = (startSec: number, name: string) => {
    const near = sections.find((s) => Math.abs(s.startSec - startSec) < MIN_SECTION_SEC)
    if (near) near.name ||= name
    else sections.push({ ...newSection(createId(), startSec), name })
  }
  // « Section 1 » était un nom automatique : les lettres le remplacent.
  for (const s of old) add(s.startSec, /^Section \d+$/.test(s.name) ? '' : s.name)
  for (const s of old) add(s.endSec, '')
  return sections.sort((a, b) => a.startSec - b.startSec)
}

function readPrototype(videoId: string): PrototypeSection[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(`piano-practice:sections:${videoId}`) ?? '[]')
    return Array.isArray(parsed) ? (parsed as PrototypeSection[]) : []
  } catch {
    return []
  }
}
