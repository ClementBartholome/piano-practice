import { onBeforeUnmount, onMounted } from 'vue'

/** Garde l'écran allumé, même vidéo en pause. Le verrou se perd dès que l'app passe en arrière-plan. */
export function useWakeLock() {
  let lock: WakeLockSentinel | null = null
  let active = true

  async function acquire() {
    if (document.visibilityState !== 'visible') return
    try {
      const acquired = await navigator.wakeLock?.request('screen')
      if (active) lock = acquired ?? null
      else await acquired?.release()
    } catch {
      // Refusé (batterie faible, navigateur ancien) : l'écran suivra le réglage du téléphone.
    }
  }

  onMounted(() => {
    void acquire()
    document.addEventListener('visibilitychange', acquire)
  })
  onBeforeUnmount(() => {
    active = false
    document.removeEventListener('visibilitychange', acquire)
    lock?.release().catch(() => {})
  })
}
