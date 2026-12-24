<script setup lang="ts">
import { computed } from 'vue'
import { formatTime } from '../../domain/format'
import type { SectionView } from '../../domain/sections'

const props = defineProps<{ section: SectionView; isLast: boolean; previousLetter: string | null; leadInSec: number }>()
const emit = defineEmits<{
  rename: [name: string]
  nudge: [bound: 'start' | 'end', deltaSec: number]
  merge: []
  leadIn: [seconds: number]
}>()
const STEP_SEC = 0.5
const LEAD_INS = [0, 1, 2, 3, 4]

const bounds = computed(() => [
  { key: 'start' as const, label: 'Début', seconds: props.section.startSec, fixed: props.section.index === 0 },
  { key: 'end' as const, label: 'Fin', seconds: props.section.endSec, fixed: props.isLast },
])
</script>

<template>
  <section class="cut-panel" :aria-label="section.label">
    <div class="name">
      <span class="badge" aria-hidden="true">{{ section.letter }}</span>
      <input
        :key="section.id" :value="section.name" placeholder="Donner un nom" maxlength="30" autocomplete="off"
        enterkeyhint="done" :aria-label="`Nom de la section ${section.letter}`"
        @change="emit('rename', ($event.target as HTMLInputElement).value)"
        @keydown.enter="($event.target as HTMLInputElement).blur()"
      />
    </div>
    <div v-for="b in bounds" :key="b.key" class="bound">
      <span class="label">{{ b.label }}</span>
      <button type="button" class="key" :disabled="b.fixed" :aria-label="`${b.label} : une demi-seconde plus tôt`" @click="emit('nudge', b.key, -STEP_SEC)">−</button>
      <output>{{ formatTime(b.seconds, true) }}</output>
      <button type="button" class="key" :disabled="b.fixed" :aria-label="`${b.label} : une demi-seconde plus tard`" @click="emit('nudge', b.key, STEP_SEC)">+</button>
    </div>
    <div class="more">
      <button v-if="previousLetter" type="button" class="merge" @click="emit('merge')">Fusionner avec {{ previousLetter }}</button>
      <label class="lead">Élan du morceau
        <select :value="leadInSec" @change="emit('leadIn', Number(($event.target as HTMLSelectElement).value))">
          <option v-for="s in LEAD_INS" :key="s" :value="s">{{ s === 0 ? 'aucun' : `${s} s` }}</option>
        </select>
      </label>
    </div>
  </section>
</template>

<style scoped>
.cut-panel { display: flex; flex-direction: column; gap: 10px; padding: 12px 16px; overflow-y: auto; }
.name { display: flex; align-items: center; gap: 12px; }
.badge { display: grid; place-items: center; width: 48px; height: 48px; flex: none; border-radius: 4px; background: var(--piece); color: var(--ink); font-size: 26px; font-weight: 750; }
input { flex: 1; min-width: 0; height: 48px; padding: 0 4px; border: 0; border-bottom: 2px solid #6d7280; border-radius: 0; background: none; font-size: 22px; font-weight: 600; }
input::placeholder { color: #a0a5b1; font-weight: 450; opacity: 1; }
input:focus { outline: none; border-color: var(--piece); }
.bound { display: grid; grid-template-columns: 52px 60px minmax(0, 1fr) 60px; align-items: center; gap: 8px; }
.bound .key { height: 50px; font-size: 24px; }
.label, .lead { font-size: 16px; color: var(--light-muted); }
output { text-align: center; font-size: 22px; font-weight: 650; }
.more { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.merge { min-height: 44px; color: var(--piece); font-size: 16px; line-height: 20px; font-weight: 600; text-align: left; text-wrap: balance; }
.lead { display: flex; align-items: center; gap: 8px; margin-left: auto; line-height: 20px; }
select { flex: none; height: 44px; padding: 0 8px; border: 0; border-radius: 10px; background: var(--key); color: var(--light); font-weight: 600; }
@media (max-height: 380px) {
  .cut-panel { gap: 6px; padding-block: 6px; }
  .badge, input { height: 42px; } .bound .key { height: 44px; }
}
</style>
