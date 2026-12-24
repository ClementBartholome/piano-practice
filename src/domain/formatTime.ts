export function formatTime(seconds: number, withTenths = false): string {
  const tenths = Math.max(0, withTenths ? Math.round(seconds * 10) : Math.floor(seconds) * 10)
  const minutes = Math.floor(tenths / 600)
  const secs = Math.floor((tenths % 600) / 10)
  const base = `${minutes}:${String(secs).padStart(2, '0')}`
  return withTenths ? `${base},${tenths % 10}` : base
}
