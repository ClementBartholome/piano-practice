const isTouchDevice = () => window.matchMedia('(pointer: coarse)').matches

/**
 * Plein écran en paysage. À appeler depuis un geste de l'utilisateur ;
 * si le navigateur refuse, l'app reste utilisable telle quelle.
 */
export async function enterImmersive(): Promise<void> {
  if (!isTouchDevice() || !document.fullscreenEnabled || document.fullscreenElement) return
  try {
    await document.documentElement.requestFullscreen({ navigationUI: 'hide' })
    // Pas encore dans les types de TypeScript.
    const orientation = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }
    await orientation.lock?.('landscape')
  } catch {
    // Sans conséquence.
  }
}

export function leaveImmersive(): void {
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
}
