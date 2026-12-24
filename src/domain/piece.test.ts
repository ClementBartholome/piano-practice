import { expect, it } from 'vitest'
import { cleanNote, NOTE_MAX_LENGTH } from './piece'

it.each([
  ['  Doigté 3-1 \n\nMain gauche seule\n', 'Doigté 3-1 \n\nMain gauche seule'],
  ['', undefined],
  [' \n\t ', undefined],
  ['a'.repeat(NOTE_MAX_LENGTH + 1), 'a'.repeat(NOTE_MAX_LENGTH)],
])('nettoie la note %j', (text, expected) => expect(cleanNote(text)).toBe(expected))
