/** 65 → « 1:05 », ou « 1:05,0 » avec les dixièmes. */
export function formatTime(seconds: number, withTenths = false): string {
  const tenths = Math.max(0, withTenths ? Math.round(seconds * 10) : Math.floor(seconds) * 10)
  const base = `${Math.floor(tenths / 600)}:${String(Math.floor((tenths % 600) / 10)).padStart(2, '0')}`
  return withTenths ? `${base},${tenths % 10}` : base
}

/** Durée de pratique en toutes lettres : « 18 minutes », « 3 h 10 ». */
export function formatDuration(seconds: number): string {
  const minutes = Math.round(seconds / 60)
  if (minutes < 1) return "moins d'une minute"
  if (minutes < 60) return plural(minutes, 'minute')
  const rest = minutes % 60
  return `${Math.floor(minutes / 60)} h${rest ? ` ${String(rest).padStart(2, '0')}` : ''}`
}

/** Écart en jours de calendrier : « aujourd'hui », « hier », « il y a 3 mois ». */
export function formatAgo(timestamp: number, now: number): string {
  const days = daysBetween(timestamp, now)
  if (days <= 0) return "aujourd'hui"
  if (days === 1) return 'hier'
  if (days < 14) return `il y a ${days} jours`
  if (days < 60) return `il y a ${Math.floor(days / 7)} semaines`
  if (days < 365) return `il y a ${Math.floor(days / 30.5)} mois`
  return `il y a ${plural(Math.floor(days / 365), 'an')}`
}

/** « septembre 2026 », ou « sept. 2026 » en abrégé. */
export function formatMonth(timestamp: number, month: 'long' | 'short' = 'long'): string {
  return new Date(timestamp).toLocaleDateString('fr-FR', { month, year: 'numeric' })
}

export function daysBetween(from: number, to: number): number {
  // Midi : un changement d'heure ne décale pas le compte.
  const noon = (timestamp: number) => new Date(timestamp).setHours(12, 0, 0, 0)
  return Math.round((noon(to) - noon(from)) / 86_400_000)
}

export function plural(count: number, noun: string, pluralForm = `${noun}s`): string {
  return `${count} ${count > 1 ? pluralForm : noun}`
}

export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}
