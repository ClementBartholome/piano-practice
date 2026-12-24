import { describe, expect, it } from 'vitest'
import { newSection, type Piece, type SectionStatus } from './piece'
import {
  becomesLearned, countByShelf, mainAction, matchesSearch, needsRefresh, previewShelf, resumeLabel, resumeSection, shelfOf, shelve,
  withStatuses,
} from './repertoire'
import { SectionCoverage } from './sectionCoverage'
import { describeSections } from './sections'

const DAY = 86_400_000
const now = new Date(2026, 5, 15, 12).getTime()
const STATUS: Record<string, SectionStatus> = { m: 'mastered', l: 'learning', t: 'todo' }

/** « mlt » : une section maîtrisée, une en cours, une à apprendre. Identifiants : a, b, c… */
function piece(statuses: string, daysAgo: number | null, lastSectionId: string | null = null): Piece {
  return {
    id: 'p', videoId: 'DOCJWYCdtU4', title: "Comptine d'un autre été", source: 'Amélie Poulain', channel: '',
    color: 'bleu', durationSec: statuses.length * 10, leadInSec: 2, lastSectionId,
    sections: [...statuses].map((c, i) => ({ ...newSection('abcdef'[i]!, i * 10), status: STATUS[c]! })),
    createdAt: now - 5 * DAY, updatedAt: now, lastPracticedAt: daysAgo === null ? null : now - daysAgo * DAY,
  }
}

it.each([
  ['mlt', 1, 'current'], ['mlt', 30, 'current'], ['mlt', 31, 'paused'], ['t', null, 'current'],
  ['mm', 1, 'learned'], ['mm', 30, 'learned'], ['mm', 31, 'review'], ['m', 400, 'review'], ['mm', null, 'learned'],
] as const)('range %s, joué il y a %s jours : %s', (statuses, days, shelf) =>
  expect(shelfOf(piece(statuses, days), now)).toBe(shelf),
)

it('ordonne les rayons, « À revoir » du plus ancien au plus récent', () => {
  const list = [piece('mm', 2), piece('mt', 3), piece('mm', 40), piece('t', 50), piece('mm', 90)]
  const shelves = shelve(list, now)
  expect(shelves.map((s) => s.shelf)).toEqual(['current', 'review', 'learned', 'paused'])
  expect(shelves[1]!.pieces).toEqual([list[4], list[2]])
  expect(shelve([list[0]!], now).map((s) => s.shelf)).toEqual(['learned'])
})

it('compte les morceaux par rayon', () => {
  const list = [piece('mm', 2), piece('mt', 3), piece('mm', 40), piece('mm', 90)]
  expect(countByShelf(list, now)).toEqual({ current: 1, review: 2, learned: 1, paused: 0 })
})

it('ne montre que 4 morceaux d’un rayon qui en a plus de 5, sauf « En cours »', () => {
  const list = Array.from({ length: 6 }, (_, i) => ({ ...piece('mm', 40), id: `p${i}` }))
  expect(previewShelf('review', list)).toEqual(list.slice(0, 4))
  expect(previewShelf('review', list.slice(1))).toHaveLength(5)
  expect(previewShelf('current', list)).toHaveLength(6)
})

it.each([
  ['ml', 'mm', true], ['tt', 'mm', true], ['mm', 'mm', false], ['mm', 'ml', false], ['lt', 'ml', false],
])('de %s à %s, devient appris : %s', (before, after, expected) =>
  expect(becomesLearned(piece(before, 1), piece(after, 1))).toBe(expected),
)

it.each([
  ['mm', 31, true], ['mlt', 90, true], ['mm', 30, false], ['ltt', 90, false], ['m', 90, false], ['mm', null, false],
] as const)('remise en route de %s après %s jours : %s', (statuses, days, expected) =>
  expect(needsRefresh(piece(statuses, days), now)).toBe(expected),
)

it.each([
  ['mlt', 'b', 'b'], ['lmt', 'b', 'c'], ['lmm', 'c', 'a'], ['mmm', 'b', 'b'], ['mlt', null, 'b'], ['mlt', 'disparue', 'b'],
])('reprise de %s après la section %s : %s', (statuses, last, expected) =>
  expect(resumeSection(piece(statuses, 1, last)).id).toBe(expected),
)

it('nomme la reprise', () => {
  expect(resumeLabel(piece('tt', null))).toBe('Commencer')
  expect(resumeLabel(piece('l', 1, 'a'))).toBe('Reprendre')
  expect(resumeLabel(piece('ml', 1, 'a'))).toBe('Reprendre à la section B')
})

it.each([['tt', null, null], ['l', 1, null], ['ml', 1, 'b']])('%s, joué il y a %s jours, désigne la section %s', (statuses, days, id) => {
  expect(mainAction(piece(statuses, days, days ? 'a' : null), now).resumedId).toBe(id)
})

it('lance le morceau entier quand il faut le remettre en route', () => {
  expect(mainAction(piece('mlt', 90, 'b'), now)).toEqual({ label: 'Remise en route', wholePiece: true, resumedId: null })
  expect(mainAction(piece('mlt', 1, 'b'), now)).toEqual({ label: 'Reprendre à la section B', wholePiece: false, resumedId: 'b' })
})

describe('date d’apprentissage', () => {
  it('se pose quand la dernière section est maîtrisée', () => {
    expect(withStatuses(piece('ml', 1), { b: 'mastered' }, now).learnedAt).toBe(now)
    expect(withStatuses(piece('lt', 1), { b: 'mastered' }, now).learnedAt).toBeUndefined()
  })
  it('reste celle de la première fois', () =>
    expect(withStatuses({ ...piece('ml', 1), learnedAt: 7 }, { b: 'mastered' }, now).learnedAt).toBe(7))
  it("n'est pas inventée pour un morceau jamais joué dans l'app", () => {
    expect(withStatuses(piece('ml', null), { b: 'mastered' }, now).learnedAt).toBeNull()
    expect(withStatuses(piece('ml', null), { b: 'todo' }, now).learnedAt).toBeUndefined()
  })
  it("n'est pas inventée pour un morceau su avant, oublié puis réappris", () => {
    const known = piece('mm', 90)
    const forgotten = { ...known, ...withStatuses(known, { b: 'learning' }, now) }
    expect(withStatuses(forgotten, { b: 'mastered' }, now).learnedAt).toBeNull()
  })
})

it.each([
  ['ete', true], ['COMPTINE', true], ['poulain compt', true], ['d’un', true], ['  ', true], ['tine', false], ['été satie', false],
  ['un autre', true], ["d'un autre", true], ['dun', true],
])('recherche « %s » : %s', (query, expected) => expect(matchesSearch(piece('m', 1), query)).toBe(expected))

it.each(["Tifa's Theme", 'Tifa’s Theme'])('recherche sans apostrophe dans « %s »', (title) => {
  const tifa = { title, source: '' }
  for (const query of ['tifa', 'tifas', 'tifas theme', "tifa's", 'tifa’s']) expect(matchesSearch(tifa, query)).toBe(true)
  expect(matchesSearch(tifa, 'tifast')).toBe(false)
})

describe('SectionCoverage', () => {
  const views = describeSections(piece('mmm', 1).sections, 30)
  const play = (c: SectionCoverage, from: number, to: number) => {
    for (let s = from; s <= to; s += 0.25) c.tick(views, s)
  }
  it('retient les sections jouées au moins à moitié', () => {
    const coverage = new SectionCoverage()
    play(coverage, 0, 16)
    expect(coverage.playedIds(views)).toEqual(['a', 'b'])
  })
  it('ignore les sauts', () => {
    const coverage = new SectionCoverage()
    play(coverage, 0, 2)
    play(coverage, 25, 26)
    expect(coverage.playedIds(views)).toEqual([])
  })
})
