<script setup lang="ts">
import { formatTime } from '../../domain/format'
import type { PlayerCommand } from '../../domain/playerCommand'
import type { SectionView } from '../../domain/sections'
import AppIcon from '../../ui/AppIcon.vue'

const props = defineProps<{
  sections: SectionView[]
  activeId: string | null
  currentSec: number
  durationSec: number
  isPlaying: boolean
  isReady: boolean
  canCut: boolean
}>()
const emit = defineEmits<{ command: [command: PlayerCommand]; editAt: [id: string, seconds: number]; cut: []; done: [] }>()

const percent = (seconds: number) => (props.durationSec > 0 ? (seconds / props.durationSec) * 100 : 0)

function onPick(section: SectionView, event: MouseEvent) {
  const box = (event.currentTarget as HTMLElement).getBoundingClientRect()
  // Au clavier, le clic n'a pas de position : on va au début de la section.
  const ratio = event.detail === 0 ? 0 : Math.min(1, Math.max(0, (event.clientX - box.left) / box.width))
  emit('editAt', section.id, section.startSec + ratio * (section.endSec - section.startSec))
}
</script>

<template>
  <section class="cut-bar" aria-label="Découpe">
    <div class="frieze">
      <button
        v-for="s in sections" :key="s.id" type="button" class="block" :class="{ active: s.id === activeId }"
        :style="{ left: `${percent(s.startSec)}%`, width: `calc(${percent(s.endSec - s.startSec)}% - 3px)` }"
        :aria-pressed="s.id === activeId" :aria-label="`${s.label}, à ${formatTime(s.startSec)}`" @click="onPick(s, $event)"
      ><b>{{ s.letter }}</b> {{ s.name }}</button>
      <span class="cursor" :style="{ left: `${percent(currentSec)}%` }" />
    </div>
    <div class="actions">
      <button type="button" class="key toggle" :disabled="!isReady" :aria-label="isPlaying ? 'Pause' : 'Lecture'" @click="emit('command', 'togglePlay')">
        <AppIcon :name="isPlaying ? 'pause' : 'play'" :size="26" />
      </button>
      <button type="button" class="key skip" :disabled="!isReady" aria-label="Reculer de 5 secondes" @click="emit('command', 'rewind')">−5</button>
      <button type="button" class="key skip" :disabled="!isReady" aria-label="Avancer de 5 secondes" @click="emit('command', 'forward')">+5</button>
      <button type="button" class="key main cut" :disabled="!canCut" @click="emit('cut')">
        <AppIcon name="cut" /><span>Couper<span class="where"> ici, à {{ formatTime(currentSec) }}</span></span>
      </button>
      <button type="button" class="key done" @click="emit('done')">Terminé</button>
    </div>
  </section>
</template>

<style scoped>
.cut-bar { container-type: inline-size; display: flex; flex-direction: column; gap: 10px; padding: 12px 16px 10px; }
.frieze { position: relative; flex: 1; }
.block {
  position: absolute; inset-block: 0; min-width: 4px; padding: 5px 0 0 10px; overflow: hidden; border-radius: 4px;
  background: var(--roll); color: var(--light); font-size: 17px; line-height: 22px; text-align: left; white-space: nowrap;
  display: block;
}
.block { display: flex; align-items: flex-start; gap: 6px; }
.block:focus-visible { outline-offset: -3px; }
.active { background: var(--piece); color: var(--ink); }
.cursor {
  position: absolute; top: 28px; bottom: -5px; width: 4px; margin-left: -2px; border-radius: 2px;
  background: #fff; box-shadow: 0 0 0 1px rgb(20 22 27 / 0.5); pointer-events: none;
}
.actions { display: flex; gap: 8px; height: 52px; }
.toggle { width: 96px; } .skip { width: 68px; } .cut { flex: 1; font-size: 19px; } .done { width: 116px; font-size: 17px; }
@container (max-width: 640px) {
  .toggle, .skip { width: 52px; font-size: 17px; } .done { width: 84px; font-size: 16px; } .cut { font-size: 16px; } .where, .cut :deep(.icon) { display: none; }
}
</style>
