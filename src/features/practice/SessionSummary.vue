<script setup lang="ts">
import { computed, ref } from 'vue'
import { capitalize, formatDuration, plural } from '../../domain/format'
import { STATUS_LABELS, type Piece, type SectionStatus } from '../../domain/piece'
import type { SectionView } from '../../domain/sections'
import SectionStrip from '../../ui/SectionStrip.vue'

const props = defineProps<{ piece: Piece; sections: SectionView[]; turns: Record<string, number>; playedIds: string[]; seconds: number }>()
const emit = defineEmits<{ resume: []; save: [statuses: Record<string, SectionStatus>] }>()

const STATUSES = Object.keys(STATUS_LABELS) as SectionStatus[]
const worked = computed(() => props.sections.filter((s) => props.turns[s.id] || props.playedIds.includes(s.id)))
const choices = ref(Object.fromEntries(worked.value.map((s) => [s.id, s.status])))
/** Aperçu : la bande suit les choix avant même l'enregistrement. */
const preview = computed(() => ({
  ...props.piece,
  sections: props.piece.sections.map((s) => ({ ...s, status: choices.value[s.id] ?? s.status })),
}))
</script>

<template>
  <div class="summary">
    <section class="recap">
      <h2 class="title">{{ capitalize(formatDuration(seconds)) }}</h2>
      <p>sur {{ piece.title }}</p>
      <SectionStrip class="overview" :piece="preview" letters />
    </section>
    <section class="review">
      <template v-if="worked.length">
        <h3>{{ worked.length > 1 ? 'Où en es-tu sur ces sections ?' : 'Où en es-tu sur cette section ?' }}</h3>
        <ul>
          <li v-for="s in worked" :key="s.id">
            <div class="who"><strong>{{ s.label }}</strong><span>{{ turns[s.id] ? plural(turns[s.id]!, 'tour') : 'Jouée' }}</span></div>
            <div class="choices" role="group" :aria-label="`Avancement de ${s.label}`">
              <button
                v-for="status in STATUSES" :key="status" type="button" :aria-pressed="choices[s.id] === status"
                @click="choices[s.id] = status"
              >{{ STATUS_LABELS[status] }}</button>
            </div>
          </li>
        </ul>
      </template>
      <h3 v-else>Bien joué. Le temps de cette séance est compté.</h3>
      <div class="end">
        <button type="button" class="btn" @click="emit('resume')">Continuer</button>
        <button type="button" class="btn solid" @click="emit('save', choices)">Enregistrer</button>
      </div>
    </section>
  </div>
</template>

<style scoped>
.summary { display: grid; grid-template-columns: minmax(240px, 36%) minmax(0, 1fr); background: var(--day); color: var(--ink); }
.recap { display: flex; flex-direction: column; min-width: 0; padding: 24px; padding-left: max(24px, env(safe-area-inset-left)); background: var(--piece); }
.recap h2 { font-size: clamp(34px, 6.4vw, 58px); line-height: 1; }
.recap p { margin-top: 10px; font-size: 19px; line-height: 25px; }
.overview { height: 60px; margin-top: auto; font-size: 17px; }
.review { display: flex; flex-direction: column; min-width: 0; min-height: 0; padding: 24px 28px 20px; }
h3 { margin: 0 0 14px; font-size: 22px; line-height: 28px; font-weight: 650; }
ul { flex: 1; min-height: 0; overflow-y: auto; }
li { display: flex; align-items: center; gap: 16px; padding: 12px 0; border-top: 1px solid var(--day-line); }
.who { width: 128px; flex: none; }
.who strong { display: block; font-size: 19px; line-height: 24px; font-weight: 650; overflow-wrap: anywhere; }
.who span { font-size: 15px; color: var(--day-muted); }
.choices { flex: 1; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
.choices button { min-height: 54px; padding: 0 4px; border-radius: 10px; background: #fff; font-size: 16px; line-height: 1.15; font-weight: 600; }
.choices [aria-pressed='true'] { background: var(--ink); color: #fff; }
.end { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: auto; padding-top: 12px; }
.end .btn { min-height: 56px; font-size: 17px; }
@media (orientation: portrait) {
  .summary { grid-template: auto minmax(0, 1fr) / 100%; }
  .overview { margin-top: 24px; }
  .review { padding-inline: 20px; }
  li { flex-direction: column; align-items: stretch; gap: 8px; }
  .who { width: auto; display: flex; justify-content: space-between; align-items: baseline; }
}
@media (max-height: 340px) { .recap, .review { padding-block: 14px; } .choices button { min-height: 46px; } li { padding: 8px 0; } }
</style>
