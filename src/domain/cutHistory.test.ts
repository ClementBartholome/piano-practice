import { describe, expect, it } from 'vitest'
import { restoreCut, type CutStep } from './cutHistory'
import { newSection, type Section } from './piece'
import { cutAt, moveStart, patchSection, removeSection } from './sections'

const a: Section = { ...newSection('a', 0), name: 'Intro', status: 'mastered' }
const b: Section = { ...newSection('b', 10), name: 'Refrain', rate: 0.75 }
const all = [a, b]
const stepOf = (sections: readonly Section[]): CutStep => ({ sections, lastSectionId: null, activeId: null })
const without = (sections: readonly Section[], id: string) => removeSection(stepOf(sections), id).sections

describe('restoreCut', () => {
  it('annule une coupe', () => expect(restoreCut(stepOf(all), cutAt(all, 5, 'n'))).toEqual(all))
  it('annule une retouche', () => expect(restoreCut(stepOf(all), moveStart(all, 'b', 2, 30))).toEqual(all))
  it.each(['a', 'b'])('rend la section %s supprimée, avec son nom, sa vitesse et les avancements', (id) =>
    expect(restoreCut(stepOf(all), without(all, id))).toEqual(all))

  it('garde un renommage fait depuis, même effacé', () => {
    const cut = cutAt(all, 5, 'n')
    expect(restoreCut(stepOf(all), patchSection(cut, 'a', { name: 'Thème' }))[0]!.name).toBe('Thème')
    expect(restoreCut(stepOf(all), patchSection(cut, 'a', { name: '' }))[0]!.name).toBe('')
  })

  it('garde un renommage à travers plusieurs annulations', () => {
    const cut = cutAt(all, 5, 'n')
    const renamed = patchSection(cut, 'b', { name: 'Pont' })
    const beforeRemoval = restoreCut(stepOf(renamed), without(renamed, 'b'))
    expect(beforeRemoval).toEqual(renamed)
    expect(restoreCut(stepOf(all), beforeRemoval)).toEqual([a, { ...b, name: 'Pont' }])
  })
})
