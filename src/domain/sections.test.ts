import { describe, expect, it } from 'vitest'
import { newSection, type Section } from './piece'
import { isLearned } from './repertoire'
import { absorberOf, canCutAt, countByStatus, cutAt, describeSections, moveStart, removeSection, sectionAt, sectionLetter } from './sections'

const a = { ...newSection('a', 0), name: 'Intro', status: 'mastered' as const, rate: 0.5 }
const b = newSection('b', 10)
const c = newSection('c', 20)
const all = [a, b, c]
const starts = (list: { startSec: number }[]) => list.map((s) => s.startSec)

it('nomme les sections comme des repères de partition', () => {
  expect([0, 25, 26, 27, 52].map(sectionLetter)).toEqual(['A', 'Z', 'AA', 'AB', 'BA'])
})

it('déduit la fin de chaque section', () => {
  const views = describeSections(all, 30)
  expect(views.map((v) => v.endSec)).toEqual([10, 20, 30])
  expect(views.map((v) => v.label)).toEqual(['A Intro', 'Section B', 'Section C'])
})

it('ne parle pas de section tant que rien n’est découpé', () => {
  expect(describeSections([b], 30)[0]!.label).toBe('Morceau entier')
})

it('résume l’avancement, sans les états absents', () => {
  expect(countByStatus(all)).toEqual([{ status: 'mastered', count: 1 }, { status: 'todo', count: 2 }])
})

it('retrouve la section jouée', () => {
  expect(sectionAt(all, 9.99)).toBe(a)
  expect(sectionAt(all, 10)).toBe(b)
  expect(sectionAt(all, 99)).toBe(c)
})

describe('découpe', () => {
  it('coupe en gardant l’ordre et les réglages', () => {
    const next = cutAt(all, 5, 'n')
    expect(next.map((s) => s.id)).toEqual(['a', 'n', 'b', 'c'])
    expect(next[1]).toMatchObject({ name: '', status: 'mastered', rate: 0.5 })
  })

  it.each([
    [0.5, false],
    [9.5, false],
    [5, true],
    [10.5, false],
    [29.5, false],
    [25, true],
  ])('à %s s : %s', (t, ok) => expect(canCutAt(all, 30, t)).toBe(ok))
})

describe('removeSection', () => {
  const remove = (id: string, sections: readonly Section[] = all, lastSectionId: string | null = null) =>
    removeSection({ sections, lastSectionId }, id)

  it('rattache la durée à la précédente, qui garde son nom et sa vitesse', () =>
    expect(remove('b').sections).toEqual([{ ...a, status: 'learning' }, c]))

  it('rattache la première à la suivante, qui commence alors à 0', () => {
    const named = { ...b, name: 'Thème', rate: 0.75 }
    expect(remove('a', [a, named, c]).sections).toEqual([{ ...named, startSec: 0, status: 'learning' }, c])
  })

  it('garde la seule section, et ignore un identifiant inconnu', () => {
    expect(remove('a', [a], 'a')).toEqual({ sections: [a], lastSectionId: 'a' })
    expect(remove('x').sections).toEqual(all)
    expect(absorberOf([a], 'a')).toBeUndefined()
    expect(absorberOf(all, 'x')).toBeUndefined()
  })

  it.each([
    ['mastered', 'mastered', 'mastered'], ['todo', 'todo', 'todo'], ['learning', 'learning', 'learning'],
    ['mastered', 'todo', 'learning'], ['todo', 'mastered', 'learning'], ['learning', 'mastered', 'learning'],
  ] as const)('%s et %s donnent %s, dans les deux sens', (first, second, expected) => {
    const sections = [{ ...a, status: first }, { ...b, status: second }]
    for (const id of ['a', 'b']) {
      const next = remove(id, sections).sections
      expect(next.map((s) => s.status)).toEqual([expected])
      expect(isLearned({ sections: next })).toBe(isLearned({ sections }))
    }
  })

  it.each([
    ['b', 'b', 'a'], ['a', 'a', 'b'], ['b', 'c', 'c'], ['b', null, null],
  ])('sans %s, la reprise passe de %s à %s', (id, before, after) =>
    expect(remove(id, all, before).lastSectionId).toBe(after))
})

describe('moveStart', () => {
  it('déplace un début', () => expect(starts(moveStart(all, 'b', -0.5, 30))).toEqual([0, 9.5, 20]))
  it('ne touche pas au début du morceau', () => expect(starts(moveStart(all, 'a', 3, 30))).toEqual([0, 10, 20]))
  it('respecte la section précédente', () => expect(starts(moveStart(all, 'b', -50, 30))).toEqual([0, 1, 20]))
  it('respecte la section suivante', () => expect(starts(moveStart(all, 'b', 50, 30))).toEqual([0, 19, 20]))
  it('respecte la fin du morceau', () => expect(starts(moveStart(all, 'c', 50, 30))).toEqual([0, 10, 29]))
})
