export interface PracticeSession {
  id: string
  pieceId: string
  startedAt: number
  activeSec: number
  /** Tours de boucle complets, par identifiant de section. */
  turns: Record<string, number>
}

export function totalSec(sessions: readonly PracticeSession[]): number {
  return sessions.reduce((sum, s) => sum + s.activeSec, 0)
}

export function totalTurns(sessions: readonly PracticeSession[], sectionId: string): number {
  return sessions.reduce((sum, s) => sum + (s.turns[sectionId] ?? 0), 0)
}

/** Lundi à minuit, heure locale. */
export function startOfWeek(date: Date): Date {
  const daysSinceMonday = (date.getDay() + 6) % 7
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - daysSinceMonday)
}

/** Secondes de pratique du lundi au dimanche, pour la semaine de `today`. */
export function secondsByWeekday(sessions: readonly PracticeSession[], today: Date): number[] {
  const monday = startOfWeek(today)
  const days = Array.from({ length: 7 }, () => 0)
  for (const session of sessions) {
    const date = new Date(session.startedAt)
    if (startOfWeek(date).getTime() !== monday.getTime()) continue
    days[(date.getDay() + 6) % 7]! += session.activeSec
  }
  return days
}
