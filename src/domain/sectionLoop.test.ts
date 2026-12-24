import { describe, expect, it } from 'vitest'
import { newSection } from './piece'
import { addTurn, loopedSections, loopLabel, rangeOf, slowestRate } from './sectionLoop'
import { describeSections, removeSection } from './sections'

const sections = [
  newSection('a', 0),
  { ...newSection('b', 10), name: 'Thème', rate: 0.75 },
  { ...newSection('c', 20), rate: 0.5, progressive: true },
  newSection('d', 30),
]
const views = describeSections(sections, 40)
const loop = (firstId: string | null, count: number) => loopedSections(views, firstId, count)
const ids = (list: { id: string }[]) => list.map((s) => s.id).join('')

describe('loopedSections', () => {
  it.each([
    ['b', 1, 'b'],
    ['b', 2, 'bc'],
    ['b', 3, 'bcd'],
    ['c', 9, 'cd'],
    [null, 2, ''],
    ['disparue', 2, ''],
  ])('depuis %s, %s section(s) : « %s »', (first, count, expected) => expect(ids(loop(first, count))).toBe(expected))

  it('ne garde jamais une section supprimée', () => {
    const { sections: left } = removeSection({ sections, lastSectionId: null }, 'c')
    expect(ids(loopedSections(left, 'b', 2))).toBe('bd')
    expect(loopedSections(left, 'c', 2)).toEqual([])
  })
})

describe('rangeOf', () => {
  it('va du début de la première à la fin de la dernière', () =>
    expect(rangeOf(loop('b', 2), 39.6)).toEqual({ startSec: 10, endSec: 30 }))
  it('garde la marge de fin de vidéo', () =>
    expect(rangeOf(loop('c', 2), 39.6)).toEqual({ startSec: 20, endSec: 39.6 }))
  it('ne donne rien sans boucle', () => expect(rangeOf([], 39.6)).toBeNull())
})

it('prend la vitesse de la section la plus lente', () => {
  expect(slowestRate(loop('a', 2))).toBe(0.75)
  expect(slowestRate(loop('a', 3))).toBe(0.5)
})

it('nomme la boucle', () => {
  expect([loop('b', 1), loop('b', 2), loop('b', 3), []].map(loopLabel)).toEqual(['B Thème', 'B à C', 'B à D', null])
})

it('compte un tour pour chaque section, sans modifier le compte précédent', () => {
  const before = { a: 4, b: 1 }
  expect(addTurn(before, loop('b', 2))).toEqual({ a: 4, b: 2, c: 1 })
  expect(before).toEqual({ a: 4, b: 1 })
})
