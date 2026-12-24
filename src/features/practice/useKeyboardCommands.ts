import { onBeforeUnmount, onMounted } from 'vue'
import type { PlayerCommand } from '../../domain/playerCommand'

const KEYS: Record<string, PlayerCommand> = {
  ' ': 'togglePlay',
  ArrowLeft: 'rewind',
  ArrowRight: 'forward',
  ArrowUp: 'previousSection',
  ArrowDown: 'nextSection',
  r: 'replaySection',
  '+': 'extendLoop',
}

/** Raccourcis sur PC. Même principe que la future entrée MIDI. */
export function useKeyboardCommands(dispatch: (command: PlayerCommand) => void) {
  function onKeydown(event: KeyboardEvent) {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const target = event.target as HTMLElement
    if (target.closest('input, textarea, select')) return
    if (event.key === ' ' && target.closest('button, a')) return // l'espace active déjà le bouton
    const command = KEYS[event.key.length === 1 ? event.key.toLowerCase() : event.key]
    if (!command) return
    event.preventDefault()
    dispatch(command)
  }
  onMounted(() => window.addEventListener('keydown', onKeydown))
  onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
}
