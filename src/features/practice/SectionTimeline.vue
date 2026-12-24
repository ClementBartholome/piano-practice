<script setup lang="ts">
import { formatTime } from '../../domain/formatTime'
import type { Section } from '../../domain/section'

const props = defineProps<{
  sections: Section[]
  activeId: string | null
  currentSec: number
  durationSec: number
  pendingStart: number | null
}>()
const emit = defineEmits<{ seek: [seconds: number]; select: [id: string] }>()

const percent = (seconds: number) =>
  props.durationSec > 0 ? `${Math.min(100, (seconds / props.durationSec) * 100)}%` : '0%'

function onTrackClick(event: MouseEvent) {
  const box = (event.currentTarget as HTMLElement).getBoundingClientRect()
  emit('seek', ((event.clientX - box.left) / box.width) * props.durationSec)
}
</script>

<template>
  <div class="timeline">
    <span class="time">{{ formatTime(currentSec) }}</span>
    <div class="track" @click="onTrackClick">
      <div class="rail" />
      <button
        v-for="s in sections"
        :key="s.id"
        type="button"
        class="section"
        :class="{ active: s.id === activeId }"
        :style="{ left: percent(s.startSec), width: percent(s.endSec - s.startSec) }"
        :aria-label="`${s.name}, de ${formatTime(s.startSec)} à ${formatTime(s.endSec)}`"
        :aria-pressed="s.id === activeId"
        @click.stop="emit('select', s.id)"
      >
        <span>{{ s.name }}</span>
      </button>
      <div
        v-if="pendingStart !== null"
        class="pending"
        :style="{ left: percent(pendingStart), width: percent(Math.max(0, currentSec - pendingStart)) }"
      />
      <div class="cursor" :style="{ left: percent(currentSec) }" />
    </div>
    <span class="time">{{ formatTime(durationSec) }}</span>
  </div>
</template>

<style scoped>
.timeline { display: flex; align-items: center; gap: 10px; height: 44px; padding: 0 10px; }
.time { font-size: 13px; color: var(--muted); min-width: 34px; text-align: center; }
.track { position: relative; flex: 1; height: 44px; cursor: pointer; }
.rail { position: absolute; inset: 20px 0; border-radius: 2px; background: var(--line); }
.section {
  position: absolute; top: 6px; height: 32px; min-width: 14px; padding: 0 6px; overflow: hidden;
  border: 1px solid var(--ground); border-radius: 4px; background: var(--key-black); color: var(--ivory);
  font-size: 12px; text-align: left; white-space: nowrap; text-overflow: ellipsis;
}
/* Section trop étroite : un bloc plein vaut mieux qu'une lettre coupée. */
.section { container-type: inline-size; }
@container (max-width: 36px) { .section span { display: none; } }
.section.active { background: var(--felt); color: #fff; }
.pending { position: absolute; top: 6px; height: 32px; min-width: 2px; background: var(--felt); opacity: 0.45; pointer-events: none; }
.cursor { position: absolute; top: 2px; bottom: 2px; width: 2px; margin-left: -1px; background: var(--ivory); pointer-events: none; }
</style>
