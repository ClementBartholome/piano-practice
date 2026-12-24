import { readonly, ref, shallowRef } from 'vue'
import { registerSW } from 'virtual:pwa-register'

/** Pas encore dans les types de TypeScript : n'existe que dans Chrome et ses dérivés. */
interface InstallPromptEvent extends Event {
  prompt(): Promise<unknown>
}

const waiting = ref(false)
const installPrompt = shallowRef<InstallPromptEvent | null>(null)
let activate: () => Promise<void> = async () => {}

/** Une nouvelle version est téléchargée et attend d'être lancée. */
export const updateReady = readonly(waiting)
/** Renseigné quand le navigateur accepte d'installer l'app, vide si elle l'est déjà. */
export const canInstall = readonly(installPrompt)

/** Lance la nouvelle version : la page se recharge. */
export const applyUpdate = () => activate()

export async function install(): Promise<void> {
  const event = installPrompt.value
  installPrompt.value = null // ne sert qu'une fois
  await event?.prompt()
}

/** À appeler au démarrage : le navigateur peut proposer l'installation très tôt. */
export function startPwa(): void {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    installPrompt.value = event as InstallPromptEvent
  })
  window.addEventListener('appinstalled', () => (installPrompt.value = null))

  activate = registerSW({
    onNeedRefresh: () => (waiting.value = true),
    onRegisteredSW: (_url, registration) => {
      // Une app installée reste ouverte des jours sans recharger : on cherche une nouvelle version à chaque retour.
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') registration?.update().catch(() => {})
      })
    },
  })
}
