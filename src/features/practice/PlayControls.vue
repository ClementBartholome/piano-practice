<script setup lang="ts">
import { formatRate } from '../../domain/playbackRate'
import type { PlayerCommand } from '../../domain/playerCommand'
import AppIcon from '../../ui/AppIcon.vue'
import type { PracticeMode } from './usePractice'

defineProps<{ isPlaying: boolean; isReady: boolean; rate: number; progressive: boolean; hasActive: boolean }>()
const emit = defineEmits<{ command: [command: PlayerCommand]; mode: [mode: PracticeMode]; finish: [] }>()
</script>

<template>
  <div class="controls">
    <button
      type="button" class="key main" :disabled="!isReady" :aria-label="isPlaying ? 'Pause' : 'Lecture'"
      @click="emit('command', 'togglePlay')"
    >
      <AppIcon :name="isPlaying ? 'pause' : 'play'" :size="46" />
    </button>
    <button type="button" class="key replay" :disabled="!isReady" @click="emit('command', 'replaySection')">
      <AppIcon name="replay" :size="26" />{{ hasActive ? 'Rejouer' : 'Au début' }}
    </button>
    <div class="pair">
      <button type="button" class="key" :disabled="!isReady" aria-label="Reculer de 5 secondes" @click="emit('command', 'rewind')">−5</button>
      <button type="button" class="key" :disabled="!isReady" aria-label="Avancer de 5 secondes" @click="emit('command', 'forward')">+5</button>
    </div>
    <button type="button" class="key" :aria-label="`Vitesse : ${formatRate(rate)}${progressive ? ', progressive' : ''}`" @click="emit('mode', 'speed')">
      {{ formatRate(rate) }}<AppIcon v-if="progressive" name="rise" :size="18" />
    </button>
    <div class="pair">
      <button type="button" class="quiet" aria-label="Découper en sections" @click="emit('mode', 'cut')"><AppIcon name="cut" /></button>
      <button type="button" class="quiet" aria-label="Terminer la séance" @click="emit('finish')"><AppIcon name="close" /></button>
    </div>
  </div>
</template>

<style scoped>
.controls { display: grid; grid-template-rows: 112fr 72fr 60fr 56fr minmax(40px, 44fr); gap: 8px; min-height: 0; }
.pair { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; min-height: 0; }
.replay { flex-direction: column; gap: 4px; font-size: 16px; }
.quiet { display: grid; place-items: center; color: var(--light-muted); border-radius: 10px; }
@media (max-height: 340px) { .replay { flex-direction: row; font-size: 15px; gap: 5px; } }
</style>
