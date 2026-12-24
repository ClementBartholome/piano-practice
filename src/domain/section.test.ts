import { describe, expect, it } from 'vitest'
import { formatTime } from './formatTime'
import { nextSectionAfter, nudgeBound } from './section'

const a = { id: 'a', name: 'A', startSec: 0, endSec: 10 }
const b = { id: 'b', name: 'B', startSec: 10, endSec: 20 }

describe('nextSectionAfter', () => {
  it('passe à la suivante, dans l’ordre de la vidéo', () => expect(nextSectionAfter([b, a], 0)).toBe(b))
  it('revient à la première après la dernière', () => expect(nextSectionAfter([b, a], 10)).toBe(a))
  it('renvoie null sans section', () => expect(nextSectionAfter([], 0)).toBeNull())
})

describe('nudgeBound', () => {
  it('garde le début dans la vidéo', () => expect(nudgeBound(a, 'start', -5, 100).startSec).toBe(0))
  it('garde la fin dans la vidéo', () => expect(nudgeBound(b, 'end', 5, 21).endSec).toBe(21))
  it('garde une durée minimale', () => expect(nudgeBound(a, 'start', 50, 100).startSec).toBe(9))
})

it('formate les durées, arrondi compris', () => {
  expect(formatTime(65.4)).toBe('1:05')
  expect(formatTime(59.96, true)).toBe('1:00,0')
  expect(formatTime(8.25, true)).toBe('0:08,3')
})
