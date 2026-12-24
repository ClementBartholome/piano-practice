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

export function plural(count: number, noun: string): string {
  return `${count} ${noun}${count > 1 ? 's' : ''}`
}

export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}
