<script setup lang="ts">
import { formatRate } from '../../domain/playbackRate'
import type { PlayerCommand } from '../../domain/playerCommand'
import AppIcon from '../../ui/AppIcon.vue'
import type { PracticeMode } from './usePractice'

defineProps<{
  isPlaying: boolean
  isReady: boolean
  rate: number
  progressive: boolean
  hasActive: boolean
  /** Faux si le morceau n'a qu'une section : il n'y a rien à enchaîner. */
  canExtend: boolean
  /** Lettre de la section qui suit la boucle. `null` : aucune à ajouter. */
  nextLetter: string | null
}>()
const emit = defineEmits<{ command: [command: PlayerCommand]; mode: [mode: PracticeMode]; finish: [] }>()
</script>

<template>
  <div class="controls">
    <button
      type="button" class="pix-btn key main" :disabled="!isReady" :aria-label="isPlaying ? 'Pause' : 'Lecture'"
      @click="emit('command', 'togglePlay')"
    >
      <AppIcon :name="isPlaying ? 'pause' : 'play'" :size="48" />
    </button>
    <button type="button" class="pix-btn key replay" :disabled="!isReady" @click="emit('command', 'replaySection')">
      <AppIcon name="replay" />{{ hasActive ? 'Rejouer' : 'Au début' }}
    </button>
    <div class="pair">
      <button type="button" class="pix-btn key num" :disabled="!isReady" aria-label="Reculer de 5 secondes" @click="emit('command', 'rewind')">−5</button>
      <button type="button" class="pix-btn key num" :disabled="!isReady" aria-label="Avancer de 5 secondes" @click="emit('command', 'forward')">+5</button>
    </div>
    <div :class="{ pair: canExtend }">
      <button type="button" class="pix-btn key rate" :aria-label="`Vitesse : ${formatRate(rate)}${progressive ? ', progressive' : ''}`" @click="emit('mode', 'speed')">
        {{ formatRate(rate) }}<AppIcon v-if="progressive" name="rise" :size="12" />
      </button>
      <button
        v-if="canExtend" type="button" class="pix-btn key num extend" :disabled="!isReady || !nextLetter"
        :aria-label="`Ajouter la section ${nextLetter ?? 'suivante'} à la boucle`" @click="emit('command', 'extendLoop')"
      >+{{ nextLetter && ` ${nextLetter}` }}</button>
    </div>
    <div class="pair">
      <button type="button" class="pix-btn key" aria-label="Découper en sections" @click="emit('mode', 'cut')"><AppIcon name="cut" /></button>
      <button type="button" class="pix-btn key" aria-label="Terminer la séance et faire le bilan" @click="emit('finish')">
        <AppIcon name="check" /><span class="word">Bilan</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.controls { container-type: inline-size; display: grid; grid-template-rows: 92fr 60fr minmax(44px, 54fr) minmax(44px, 52fr) minmax(52px, 54fr); gap: 8px; min-height: 0; }
.controls > div { display: grid; min-height: 0; }
.pair { grid-template-columns: 1fr 1fr; gap: 8px; }
/* « Découper » et « Bilan » quittent l'écoute : un groupe à part, quand la hauteur le permet. */
@media (min-height: 340px) {
  .controls { grid-template-rows: 92fr 60fr minmax(44px, 54fr) minmax(44px, 52fr) minmax(56px, 62fr); }
  .controls > :last-child { margin-top: var(--s2); }
}
.extend { --edge: var(--piece); white-space: nowrap; }
.replay { flex-direction: column; gap: 2px; font-size: 16px; }
/* En paysage, le bouton est trop étroit pour un mot lisible depuis le piano. */
@container (max-width: 180px) {
  .word { display: none; }
  .pair .rate { flex-direction: column; gap: 1px; font-size: 18px; line-height: 20px; font-stretch: 75%; }
}
@media (max-height: 340px) { .replay { flex-direction: row; font-size: 15px; gap: 5px; } }
</style>
