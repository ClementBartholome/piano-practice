<script setup lang="ts">
import { computed } from 'vue'
import { formatRate, TARGET_RATE, TURNS_PER_STEP } from '../../domain/playbackRate'

const props = defineProps<{
  rates: number[]
  rate: number
  progressive: boolean
  /** `null` : le morceau se joue en entier, sans boucle. */
  loopLabel: string | null
  isChained: boolean
}>()
const emit = defineEmits<{ change: [patch: { rate?: number; progressive?: boolean }]; close: [] }>()

const choices = computed(() => props.rates.filter((r) => r >= 0.5 && r <= 1.25))
const help = computed(() => {
  if (!props.loopLabel) return 'Pour tout le morceau.'
  if (props.isChained) return `Pour ${props.loopLabel}. Chaque section garde sa propre vitesse.`
  if (!props.progressive) return `Mémorisée pour ${props.loopLabel}.`
  if (props.rate >= TARGET_RATE) return `Choisis une vitesse sous ${formatRate(TARGET_RATE)} pour accélérer.`
  return `Départ à ${formatRate(props.rate)}, puis un cran de plus tous les ${TURNS_PER_STEP} tours, jusqu'à ${formatRate(TARGET_RATE)}.`
})
</script>

<template>
  <section class="speed-panel">
    <h2>Vitesse</h2>
    <div class="rates">
      <button
        v-for="r in choices" :key="r" type="button" class="key" :class="{ main: r === rate }"
        :aria-pressed="r === rate" @click="emit('change', { rate: r })"
      >{{ formatRate(r) }}</button>
    </div>
    <button
      v-if="loopLabel && !isChained" type="button" role="switch" class="switch" :aria-checked="progressive"
      @click="emit('change', { progressive: !progressive })"
    >Progressive<span class="track" aria-hidden="true" /></button>
    <p>{{ help }}</p>
    <button type="button" class="key back" @click="emit('close')">Revenir</button>
  </section>
</template>

<style scoped>
.speed-panel { display: flex; flex-direction: column; gap: 10px; overflow-y: auto; }
h2 { font-size: 18px; line-height: 24px; font-weight: 650; }
.rates { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.rates .key { min-height: 56px; }
.switch { display: flex; align-items: center; justify-content: space-between; min-height: 44px; font-size: 16px; font-weight: 600; }
.track { position: relative; width: 48px; height: 28px; border-radius: 14px; background: #4a4e59; }
.track::after { content: ''; position: absolute; top: 4px; left: 4px; width: 20px; height: 20px; border-radius: 10px; background: var(--light); }
[aria-checked='true'] .track { background: var(--piece); }
[aria-checked='true'] .track::after { left: 24px; background: var(--ink); }
p { font-size: 15px; line-height: 21px; color: var(--light-muted); }
.back { flex: none; min-height: 52px; margin-top: auto; font-size: 17px; }
@media (max-height: 340px) { .rates .key { min-height: 46px; } .back { min-height: 46px; } p { line-height: 19px; font-size: 14px; } .speed-panel { gap: 6px; } }
</style>
