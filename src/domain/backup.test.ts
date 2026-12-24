import { describe, expect, it } from 'vitest'
import { backupFileName, createBackup, parseBackup } from './backup'
import { newSection, NOTE_MAX_LENGTH, type Piece } from './piece'

const piece: Piece = {
  id: 'p', videoId: 'DOCJWYCdtU4', title: 'Titre', source: '', channel: '', color: 'vert', durationSec: 100,
  sections: [newSection('a', 0), newSection('b', 30)], leadInSec: 2, lastSectionId: 'b',
  createdAt: 1, updatedAt: 2, lastPracticedAt: null,
}
const session = { id: 's', pieceId: 'p', startedAt: 3, activeSec: 60, turns: { a: 4 } }
const backup = createBackup([piece], [session], 5)
const parse = (value: unknown) => parseBackup(JSON.stringify(value))
const withPiece = (patch: object) => ({ ...backup, pieces: [{ ...piece, ...patch }] })

describe('sauvegarde', () => {
  it('se relit à l’identique', () => expect(parse(backup)).toEqual(backup))
  it('accepte une bibliothèque vide', () => expect(parse(createBackup([], [], 5)).pieces).toEqual([]))

  it('garde la note, avec ses retours à la ligne', () =>
    expect(parse(withPiece({ note: 'Doigté 3-1\nmesure 12' })).pieces[0]!.note).toBe('Doigté 3-1\nmesure 12'))
  it('accepte un ancien morceau, sans note', () => expect(parse(backup).pieces[0]).not.toHaveProperty('note'))

  it.each(['', 'bonjour', 'null', '[]', '{"pieces":[]}'])('refuse un fichier étranger : %s', (text) =>
    expect(() => parseBackup(text)).toThrow("n'est pas une sauvegarde"),
  )
  it('refuse une version plus récente', () =>
    expect(() => parse({ ...backup, version: 2 })).toThrow('plus récente'))

  it.each([
    ['vidéo invalide', withPiece({ videoId: '../../autre' })],
    ['couleur inconnue', withPiece({ color: 'noir' })],
    ['aucune section', withPiece({ sections: [] })],
    ['début du morceau manquant', withPiece({ sections: [newSection('a', 5)] })],
    ['sections en désordre', withPiece({ sections: [newSection('a', 0), newSection('b', 9), newSection('c', 4)] })],
    ['statut inconnu', withPiece({ sections: [{ ...newSection('a', 0), status: 'toString' }] })],
    ['date impossible', withPiece({ lastPracticedAt: 1e300 })],
    ['note illisible', withPiece({ note: 12 })],
    ['note trop longue', withPiece({ note: 'a'.repeat(NOTE_MAX_LENGTH + 1) })],
    ['doublon', { ...backup, pieces: [piece, piece] }],
    ['tours invalides', { ...backup, sessions: [{ ...session, turns: { a: 'x' } }] }],
    ['séances absentes', { ...backup, sessions: undefined }],
  ])('refuse un contenu abîmé : %s', (_label, value) => expect(() => parse(value)).toThrow('abîmée'))

  it('date le fichier à l’heure locale', () =>
    expect(backupFileName(new Date(2026, 2, 9, 0, 30))).toBe('piano-practice-2026-03-09.json'))
})
