<script setup lang="ts">
import { formatTime } from '../../domain/formatTime'
import type { PlayerCommand } from '../../domain/playerCommand'
import type { Section } from '../../domain/section'

defineProps<{ active: Section | null; pendingStart: number | null; notice: string; leadInSec: number }>()
const emit = defineEmits<{
  command: [command: PlayerCommand]
  nudge: [bound: 'start' | 'end', delta: number]
  rename: [name: string]
  remove: []
  leadIn: [seconds: number]
}>()
const STEP = 0.5
const LEAD_INS = [0, 1, 2, 3, 4]
</script>

<template>
  <div class="edit">
    <div class="marks">
      <button type="button" class="key" @click="emit('command', 'markStart')">Début ici</button>
      <button type="button" class="key" :disabled="pendingStart === null" @click="emit('command', 'markEnd')">Fin ici</button>
    </div>
    <p v-if="notice" class="hint" role="alert">{{ notice }}</p>
    <p v-else-if="pendingStart !== null" class="hint">
      Début à {{ formatTime(pendingStart, true) }}. Laisse jouer, puis touche « Fin ici ».
    </p>
    <template v-else-if="active">
      <input
        :key="active.id" class="name" :value="active.name" aria-label="Nom de la section" maxlength="40"
        @change="emit('rename', ($event.target as HTMLInputElement).value)"
        @keydown.enter="($event.target as HTMLInputElement).blur()"
      />
      <div v-for="bound in (['start', 'end'] as const)" :key="bound" class="bound">
        <button type="button" class="key black" :aria-label="`${bound === 'start' ? 'Début' : 'Fin'} : reculer de 0,5 s`" @click="emit('nudge', bound, -STEP)">−</button>
        <span>
          <small>{{ bound === 'start' ? 'Début' : 'Fin' }}</small>
          {{ formatTime(bound === 'start' ? active.startSec : active.endSec, true) }}
        </span>
        <button type="button" class="key black" :aria-label="`${bound === 'start' ? 'Début' : 'Fin'} : avancer de 0,5 s`" @click="emit('nudge', bound, STEP)">+</button>
      </div>
      <button type="button" class="link" @click="emit('remove')">Supprimer la section</button>
    </template>
    <p v-else class="hint">Lance la vidéo et touche « Début ici » au moment voulu.</p>
    <label class="lead">
      Élan
      <select :value="leadInSec" @change="emit('leadIn', Number(($event.target as HTMLSelectElement).value))">
        <option v-for="s in LEAD_INS" :key="s" :value="s">{{ s === 0 ? 'aucun' : `${s} s` }}</option>
      </select>
    </label>
  </div>
</template>

<style scoped>
.edit { display: flex; flex-direction: column; gap: 6px; min-height: 100%; }
.marks { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
.marks .key { min-height: 52px; }
.hint { margin: 4px 2px; font-size: 14px; line-height: 1.4; color: var(--muted); }
.name { width: 100%; min-height: 40px; }
.bound { display: grid; grid-template-columns: 48px 1fr 48px; align-items: center; text-align: center; }
.bound .key { min-height: 44px; font-size: 20px; }
.bound small { display: block; font-size: 12px; color: var(--muted); }
.link { min-height: 40px; border: 0; background: none; color: var(--felt-text); font-size: 14px; }
.lead { display: flex; align-items: center; justify-content: space-between; margin-top: auto; font-size: 14px; color: var(--muted); }
.lead select { min-height: 40px; }
</style>
