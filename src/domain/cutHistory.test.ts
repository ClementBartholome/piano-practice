import { describe, expect, it } from 'vitest'
import { restoreCut, type CutStep } from './cutHistory'
import { newSection, type Section } from './piece'
import { cutAt, mergeWithPrevious, moveStart, patchSection } from './sections'

const a: Section = { ...newSection('a', 0), name: 'Intro', status: 'mastered' }
const b: Section = { ...newSection('b', 10), name: 'Refrain', rate: 0.75 }
const all = [a, b]
const stepOf = (sections: readonly Section[]): CutStep => ({ sections, activeId: null })

describe('restoreCut', () => {
  it('annule une coupe', () => expect(restoreCut(stepOf(all), cutAt(all, 5, 'n'))).toEqual(all))
  it('annule une retouche', () => expect(restoreCut(stepOf(all), moveStart(all, 'b', 2, 30))).toEqual(all))
  it('rend la section fusionnée, avec son nom, sa vitesse et les avancements', () =>
    expect(restoreCut(stepOf(all), mergeWithPrevious(all, 'b'))).toEqual(all))

  it('garde un renommage fait depuis, même effacé', () => {
    const cut = cutAt(all, 5, 'n')
    expect(restoreCut(stepOf(all), patchSection(cut, 'a', { name: 'Thème' }))[0]!.name).toBe('Thème')
    expect(restoreCut(stepOf(all), patchSection(cut, 'a', { name: '' }))[0]!.name).toBe('')
  })

  it('garde un renommage à travers plusieurs annulations', () => {
    const cut = cutAt(all, 5, 'n')
    const renamed = patchSection(cut, 'b', { name: 'Pont' })
    const merged = mergeWithPrevious(renamed, 'b')
    const beforeMerge = restoreCut(stepOf(renamed), merged)
    expect(beforeMerge).toEqual(renamed)
    expect(restoreCut(stepOf(all), beforeMerge)).toEqual([a, { ...b, name: 'Pont' }])
  })
})
