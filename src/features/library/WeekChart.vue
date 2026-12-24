<script setup lang="ts">
import { computed } from 'vue'
import { capitalize, formatDuration } from '../../domain/format'
import { secondsByWeekday, totalSec, type PracticeSession } from '../../domain/practiceSession'

const props = defineProps<{ sessions: PracticeSession[] }>()
const NAMES = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche']

const total = computed(() => totalSec(props.sessions))
const days = computed(() => {
  const seconds = secondsByWeekday(props.sessions, new Date())
  // Échelle d'au moins 30 min : une première séance de 2 min ne remplit pas le graphique.
  const max = Math.max(30 * 60, ...seconds)
  return seconds.map((s, i) => ({ name: NAMES[i]!, seconds: s, height: `${(s / max) * 100}%` }))
})
</script>

<template>
  <section class="week">
    <h2>{{ total > 0 ? `${capitalize(formatDuration(total))} cette semaine` : 'Pas encore de pratique cette semaine' }}</h2>
    <ul v-if="total > 0">
      <li v-for="d in days" :key="d.name">
        <span class="sr-only">{{ d.name }} : {{ d.seconds > 0 ? formatDuration(d.seconds) : 'rien' }}</span>
        <span class="slot" aria-hidden="true"><span class="bar" :class="{ none: !d.seconds }" :style="{ height: d.height }" /></span>
        <span class="day" aria-hidden="true">{{ d.name.charAt(0).toUpperCase() }}</span>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.week { margin-bottom: 16px; }
h2 { font-size: 17px; line-height: 22px; font-weight: 600; }
ul { display: flex; gap: 6px; margin-top: 10px; }
li { flex: 1; }
.slot { display: flex; align-items: flex-end; height: 72px; }
.bar { width: 100%; min-height: 3px; border-radius: 3px; background: var(--ink); }
.none { background: var(--day-line); }
.day { display: block; margin-top: 6px; font-size: 14px; line-height: 18px; text-align: center; color: var(--day-muted); }
</style>
