import { describe, expect, it } from 'vitest'
import { newSection } from './piece'
import { canCutAt, cutAt, describeSections, mergeWithPrevious, moveStart, sectionAt, sectionLetter } from './sections'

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

  it('fusionne avec la précédente, sauf la première', () => {
    expect(mergeWithPrevious(all, 'b').map((s) => s.id)).toEqual(['a', 'c'])
    expect(mergeWithPrevious(all, 'a')).toEqual(all)
  })

  it.each([
    ['mastered', 'mastered', 'mastered'], ['todo', 'todo', 'todo'], ['learning', 'learning', 'learning'],
    ['mastered', 'todo', 'learning'], ['todo', 'mastered', 'learning'], ['learning', 'mastered', 'learning'],
  ] as const)('fusionne %s et %s en %s', (first, second, expected) => {
    const merged = mergeWithPrevious([{ ...a, status: first }, { ...b, status: second }, c], 'b')
    expect(merged).toEqual([{ ...a, status: expected }, c])
  })
})

describe('moveStart', () => {
  it('déplace un début', () => expect(starts(moveStart(all, 'b', -0.5, 30))).toEqual([0, 9.5, 20]))
  it('ne touche pas au début du morceau', () => expect(starts(moveStart(all, 'a', 3, 30))).toEqual([0, 10, 20]))
  it('respecte la section précédente', () => expect(starts(moveStart(all, 'b', -50, 30))).toEqual([0, 1, 20]))
  it('respecte la section suivante', () => expect(starts(moveStart(all, 'b', 50, 30))).toEqual([0, 19, 20]))
  it('respecte la fin du morceau', () => expect(starts(moveStart(all, 'c', 50, 30))).toEqual([0, 10, 29]))
})
