<script setup lang="ts">
import type { PlayerCommand } from '../../domain/playerCommand'

defineProps<{
  isPlaying: boolean
  loopEnabled: boolean
  hasActive: boolean
  hasSections: boolean
  rate: number
  rates: number[]
}>()
const emit = defineEmits<{ command: [command: PlayerCommand] }>()
const formatRate = (rate: number) => `${String(rate).replace('.', ',')}×`
</script>

<template>
  <div class="play">
    <button type="button" class="key main" @click="emit('command', 'togglePlay')">
      {{ isPlaying ? 'Pause' : 'Lecture' }}
    </button>
    <button type="button" class="key" @click="emit('command', 'replaySection')">
      {{ hasActive ? 'Rejouer' : 'Au début' }}
    </button>
    <button type="button" class="key" @click="emit('command', 'rewind')">−5 s</button>
    <button type="button" class="key black" :disabled="!hasSections" @click="emit('command', 'nextSection')">
      Suivante
    </button>
    <button
      type="button" class="key black" :class="{ on: loopEnabled }"
      :aria-pressed="loopEnabled" @click="emit('command', 'toggleLoop')"
    >
      Boucle {{ loopEnabled ? 'oui' : 'non' }}
    </button>
    <div class="rate" role="group" aria-label="Vitesse">
      <button type="button" class="key black" aria-label="Ralentir" :disabled="rate === rates[0]" @click="emit('command', 'slower')">−</button>
      <output>{{ formatRate(rate) }}</output>
      <button type="button" class="key black" aria-label="Accélérer" :disabled="rate === rates.at(-1)" @click="emit('command', 'faster')">+</button>
    </div>
  </div>
</template>

<style scoped>
.play { display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: 1.5fr 1.2fr 1fr 1fr; gap: 6px; height: 100%; }
.main, .rate { grid-column: 1 / -1; }
.main { font-size: 20px; }
.rate { display: grid; grid-template-columns: 1fr 1fr 1fr; align-items: stretch; gap: 6px; }
output { display: grid; place-items: center; font-size: 17px; font-weight: 600; }
.rate .key { font-size: 22px; }
</style>
