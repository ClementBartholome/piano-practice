import { describe, expect, it } from 'vitest'
import { formatAgo, formatDuration, formatTime } from './format'
import { progressiveRate } from './playbackRate'
import { PracticeClock } from './practiceClock'
import { secondsByWeekday, startOfWeek, totalTurns } from './practiceSession'
import { replaceSuggestion, suggestTitle } from './videoTitle'

describe('progressiveRate', () => {
  const rates = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2]
  it.each([
    [0.5, 0, 0.5],
    [0.5, 2, 0.5],
    [0.5, 3, 0.75],
    [0.5, 6, 1],
    [0.5, 60, 1],
    [1.25, 9, 1.25],
  ])('départ %s, %s tours : %s', (start, turns, expected) =>
    expect(progressiveRate(start, turns, rates)).toBe(expected),
  )
})

describe('PracticeClock', () => {
  const run = (clock: PracticeClock, from: number, seconds: number, playing: boolean) => {
    for (let s = 0; s <= seconds; s++) clock.tick((from + s) * 1000, playing)
    return from + seconds
  }

  it('compte la lecture', () => {
    const clock = new PracticeClock()
    run(clock, 0, 60, true)
    expect(clock.activeSec).toBe(60)
  })

  it('ajoute une pause courte une fois la lecture reprise', () => {
    const clock = new PracticeClock()
    let t = run(clock, 0, 60, true)
    t = run(clock, t, 30, false)
    expect(clock.activeSec).toBe(60)
    run(clock, t, 10, true)
    expect(clock.activeSec).toBe(100)
  })

  it('ignore une pause longue', () => {
    const clock = new PracticeClock()
    let t = run(clock, 0, 60, true)
    t = run(clock, t, 300, false)
    run(clock, t, 10, true)
    expect(clock.activeSec).toBe(70)
  })

  it('ignore la mise en veille et l’attente avant la première lecture', () => {
    const clock = new PracticeClock()
    let t = run(clock, 0, 90, false)
    t = run(clock, t, 10, true)
    clock.tick((t + 3600) * 1000, true)
    run(clock, t + 3600, 5, true)
    expect(clock.activeSec).toBe(15)
  })
})

describe('semaine', () => {
  const session = (date: Date, activeSec: number) => ({
    id: String(date), pieceId: 'p', startedAt: date.getTime(), activeSec, turns: { a: 2 },
  })
  const thursday = new Date(2026, 11, 24, 12)

  it('commence le lundi, même vue du dimanche', () => {
    expect(startOfWeek(thursday)).toEqual(new Date(2026, 11, 21))
    expect(startOfWeek(new Date(2026, 11, 27, 23))).toEqual(new Date(2026, 11, 21))
  })

  it('range les séances par jour', () => {
    const sessions = [
      session(new Date(2026, 11, 20, 20), 999),
      session(new Date(2026, 11, 21, 8), 60),
      session(new Date(2026, 11, 24, 9), 100),
      session(new Date(2026, 11, 24, 18), 50),
    ]
    expect(secondsByWeekday(sessions, thursday)).toEqual([60, 0, 0, 150, 0, 0, 0])
    expect(totalTurns(sessions, 'a')).toBe(8)
    expect(totalTurns(sessions, 'inconnue')).toBe(0)
  })
})

it('formate les durées', () => {
  expect(formatTime(65.4)).toBe('1:05')
  expect(formatTime(59.96, true)).toBe('1:00,0')
  expect([20, 60, 1080, 3600, 11400].map(formatDuration)).toEqual([
    "moins d'une minute", '1 minute', '18 minutes', '1 h', '3 h 10',
  ])
})

it.each([
  ['Final Fantasy X - To Zanarkand - Piano Tutorial with Sheet Music', 'To Zanarkand', 'Final Fantasy X'],
  ["Final Fantasy VII Remake - Tifa's Theme | Piano Tutorial", "Tifa's Theme", 'Final Fantasy VII Remake'],
  ['Clair de lune (Synthesia)', 'Clair de lune', ''],
  ['Piano Tutorial', 'Piano Tutorial', ''],
])('propose un titre pour « %s »', (video, title, source) => expect(suggestTitle(video)).toEqual({ title, source }))

it.each([
  ['', '', 'Secunda', 'Secunda'],
  ['To Zanarkand', 'To Zanarkand', 'Secunda', 'Secunda'],
  ['Skyrim', 'Skyrim', '', ''],
  ['Mon titre', 'To Zanarkand', 'Secunda', 'Mon titre'],
])('champ « %s », suggestion « %s » puis « %s » : « %s »', (value, previous, next, expected) =>
  expect(replaceSuggestion(value, previous, next)).toBe(expected),
)

describe('formatAgo', () => {
  const now = new Date(2026, 5, 15, 0, 30).getTime()
  const at = (daysAgo: number, hour = 23) => new Date(2026, 5, 15 - daysAgo, hour).getTime()
  it.each([
    [0, "aujourd'hui"], [1, 'hier'], [13, 'il y a 13 jours'], [14, 'il y a 2 semaines'], [59, 'il y a 8 semaines'],
    [61, 'il y a 2 mois'], [364, 'il y a 11 mois'], [365, 'il y a 1 an'], [800, 'il y a 2 ans'],
  ])('%s jours : %s', (days, expected) => expect(formatAgo(at(days), now)).toBe(expected))
})
