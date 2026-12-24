<script setup lang="ts">
import { computed, ref } from 'vue'
import { capitalize, formatDuration, plural } from '../../domain/format'
import { STATUS_LABELS, type Piece, type SectionStatus } from '../../domain/piece'
import type { SectionView } from '../../domain/sections'
import piano from '../../assets/piano.svg'
import AppIcon from '../../ui/AppIcon.vue'
import SectionStrip from '../../ui/SectionStrip.vue'

const props = defineProps<{ piece: Piece; sections: SectionView[]; turns: Record<string, number>; playedIds: string[]; seconds: number }>()
const emit = defineEmits<{ resume: []; save: [statuses: Record<string, SectionStatus>] }>()

const STATUSES = Object.keys(STATUS_LABELS) as SectionStatus[]
const worked = computed(() => props.sections.filter((s) => props.turns[s.id] || props.playedIds.includes(s.id)))
const choices = ref(Object.fromEntries(worked.value.map((s) => [s.id, s.status])))
const duration = computed(() => capitalize(formatDuration(props.seconds)))
/** Aperçu : la bande suit les choix avant même l'enregistrement. */
const preview = computed(() => ({
  ...props.piece,
  sections: props.piece.sections.map((s) => ({ ...s, status: choices.value[s.id] ?? s.status })),
}))
</script>

<template>
  <div class="summary">
    <section class="recap on-night">
      <h2 class="title" :class="duration.length > 12 ? 'm' : 'l'">{{ duration }}</h2>
      <p>sur {{ piece.title }}</p>
      <div class="decor" aria-hidden="true">
        <AppIcon name="note" /><AppIcon name="note" :size="12" /><AppIcon name="note" />
        <img :src="piano" alt="" />
      </div>
      <SectionStrip class="overview" :piece="preview" letters />
    </section>
    <section class="review">
      <div class="pix-win sheet">
        <template v-if="worked.length">
          <h3 class="title">{{ worked.length > 1 ? 'Où en es-tu sur ces sections ?' : 'Où en es-tu sur cette section ?' }}</h3>
          <ul>
            <li v-for="s in worked" :key="s.id">
              <div class="who"><strong>{{ s.label }}</strong><span>{{ turns[s.id] ? plural(turns[s.id]!, 'tour') : 'Jouée' }}</span></div>
              <div class="choices" role="group" :aria-label="`Avancement de ${s.label}`">
                <button
                  v-for="status in STATUSES" :key="status" type="button" class="pix-btn" :aria-pressed="choices[s.id] === status"
                  @click="choices[s.id] = status"
                >{{ STATUS_LABELS[status] }}</button>
              </div>
            </li>
          </ul>
        </template>
        <h3 v-else class="title">Bien joué. Le temps de cette séance est compté.</h3>
      </div>
      <div class="end">
        <button type="button" class="pix-btn quiet btn" @click="emit('resume')">Continuer</button>
        <button type="button" class="pix-btn piece btn" @click="emit('save', choices)">Enregistrer</button>
      </div>
    </section>
  </div>
</template>

<style scoped>
.summary { display: grid; grid-template-columns: 290px minmax(0, 1fr); background: var(--night); color: var(--paper); }

/* Le ciel s'éclaircit vers le bas : le texte reste dans les bandes sombres du haut. */
.recap {
  position: relative; min-width: 0; overflow: hidden; padding: var(--s3); color: #fff;
  background: linear-gradient(#241c4f 0 56px, #38286a 0 112px, #56347c 0 168px, #7d4383 0 224px, #a95a80 0 270px, #d27a74 0);
}
.recap .title { line-height: 50px; text-shadow: var(--u) var(--u) 0 #08070f; }
.recap .title.m { line-height: 40px; }
.recap p {
  position: relative; z-index: 1; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; overflow: hidden;
  margin-top: 4px; font-size: 16px; line-height: 21px; text-shadow: 1px 1px 0 #08070f; overflow-wrap: anywhere;
}
/* Le sol est un clavier, posé sur la bande d'avancement. */
.decor {
  position: absolute; inset: auto 0 0; height: 60px;
  background: repeating-linear-gradient(90deg, #fff6e4 0 14px, #08070f 14px 16px) 0 0 / 100% 10px no-repeat, var(--night);
}
.decor img { position: absolute; left: 50%; bottom: 60px; width: 136px; height: 60px; margin-left: -68px; image-rendering: pixelated; }
.decor svg { position: absolute; color: var(--gold-text); }
.decor svg:nth-child(1) { left: 40px; bottom: 128px; }
.decor svg:nth-child(2) { left: 92px; bottom: 150px; }
.decor svg:nth-child(3) { right: 40px; bottom: 136px; }
.overview { position: absolute; inset: auto var(--s3) var(--s2); height: 34px; }

.review { display: flex; flex-direction: column; gap: 8px; min-width: 0; min-height: 0; padding: 8px; }
.sheet { flex: 1; display: flex; flex-direction: column; min-height: 0; padding: calc(var(--u) * 2 + var(--s1)) calc(var(--u) * 5 + var(--s1)); }
h3 { padding: 0 var(--s1) var(--s1); color: var(--gold-text); }
ul { flex: 1; min-height: 0; overflow-y: auto; }
li { display: grid; grid-template-columns: 112px minmax(0, 1fr); gap: var(--s2); align-items: center; min-height: 56px; padding: var(--s1); border-top: 2px solid var(--night-line); }
.who strong { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; overflow: hidden; font: 400 22px/24px var(--font-pixel); overflow-wrap: anywhere; }
.who span { font-size: 14px; line-height: 18px; color: var(--mist); }
.choices { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 4px; }
.choices .pix-btn { --face: var(--night-3); --hi: var(--night-top); --sh: var(--night-2); --edge: var(--night-line); min-height: 48px; color: var(--paper); font-size: 15px; line-height: 1.1; font-weight: 600; }
.choices .pix-btn[aria-pressed='true'] { --face: var(--paper); --hi: #fff; --sh: var(--gold-sh); --edge: var(--gold-hi); color: var(--ink); }
.end { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
@media (orientation: portrait) {
  .summary { grid-template: 260px minmax(0, 1fr) / 100%; }
  .decor svg:nth-child(2) { bottom: 136px; }
  li { grid-template-columns: 100%; gap: var(--s1); padding: var(--s2) var(--s1); }
  .who { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
  .who span { flex: none; }
}
@media (max-width: 350px) { .choices .pix-btn { font-size: 14px; } }
</style>
