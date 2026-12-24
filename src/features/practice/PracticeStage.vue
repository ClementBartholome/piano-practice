<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { onBeforeRouteLeave, useRouter } from 'vue-router'
import type { Piece, SectionStatus } from '../../domain/piece'
import type { PlayerCommand } from '../../domain/playerCommand'
import { becomesLearned } from '../../domain/repertoire'
import { loopLabel } from '../../domain/sectionLoop'
import { requestCheer } from '../../ui/cheer'
import CutBar from './CutBar.vue'
import CutPanel from './CutPanel.vue'
import { enterImmersive, leaveImmersive } from './immersive'
import PlayControls from './PlayControls.vue'
import SectionRoll from './SectionRoll.vue'
import SessionSummary from './SessionSummary.vue'
import SpeedPanel from './SpeedPanel.vue'
import { useKeyboardCommands } from './useKeyboardCommands'
import { usePractice, type PracticeOptions } from './usePractice'
import { useWakeLock } from './useWakeLock'

const props = defineProps<{ initial: Piece; options: PracticeOptions }>()
const router = useRouter()
const container = ref<HTMLElement | null>(null)

const {
  active, canCut, canUndo, currentSec, durationSec, error, isChained, isPlaying, isReady, looped, mode, nextToLoop, piece,
  playedIds, rate, rates, sections, sessionSec, sessionTurns, wholeRate,
  cut, dispatch, editAt, nudge, removeActive, rename, saveSession, select, setLeadIn, setMode,
  setSpeed, setStatuses, undo,
} = usePractice(props.initial, props.options, container)

useKeyboardCommands(dispatch)
useWakeLock()
onBeforeUnmount(leaveImmersive)

// Chaque appui redemande le plein écran : un geste retour ou un rechargement a pu le fermer.
function onCommand(command: PlayerCommand) {
  void enterImmersive()
  dispatch(command)
}

function onSelect(id: string) {
  void enterImmersive()
  select(id)
}

const hasPracticed = computed(() => sessionSec.value >= 5)
/** Sortie voulue par un bouton. Sert aussi à ignorer un second appui, qui reculerait d'une page de trop. */
let isLeaving = false

function finish() {
  if (hasPracticed.value) setMode('summary')
  else leave()
}

/** Le lecteur ne reste pas derrière la fiche : on recule jusqu'à elle, ou elle prend sa place. */
function leave() {
  if (isLeaving) return
  isLeaving = true
  const target = router.resolve({ name: 'piece', params: { id: piece.value.id } })
  if (window.history.state?.back === target.fullPath) router.back()
  else void router.replace(target)
}

// Le geste retour passe lui aussi par le bilan. Depuis le bilan, il quitte sans rien noter.
onBeforeRouteLeave(() => {
  if (isLeaving || mode.value === 'summary' || !hasPracticed.value) return true
  setMode('summary')
  return false
})

async function saveSummary(statuses: Record<string, SectionStatus>) {
  // La séance d'abord : c'est elle qui dit que le morceau a été joué, donc que la date d'apprentissage est connue.
  await saveSession()
  const before = piece.value
  setStatuses(statuses)
  if (becomesLearned(before, piece.value)) requestCheer(before.id)
  leave()
}
</script>

<template>
  <main class="practice" :class="mode" :data-color="piece.color">
    <h1 class="sr-only">{{ piece.title }}</h1>
    <div class="frame"><div class="layout">
      <section class="stage" aria-label="Vidéo">
        <div ref="container" class="video" />
      </section>

      <div v-if="mode === 'play'" class="side play">
        <SectionRoll
          :sections="sections" :loop-ids="looped.map((s) => s.id)" :current-sec="currentSec"
          :lead-in-sec="piece.leadInSec" :disabled="!isReady" @select="onSelect"
        />
        <PlayControls
          :is-playing="isPlaying" :is-ready="isReady" :rate="rate" :has-active="active !== null"
          :progressive="!isChained && (active?.progressive ?? false)"
          :can-extend="sections.length > 1" :next-letter="nextToLoop?.letter ?? null"
          @command="onCommand" @mode="setMode" @finish="finish"
        />
      </div>

      <SpeedPanel
        v-else-if="mode === 'speed'" class="side"
        :rates="rates" :rate="isChained ? rate : (active?.rate ?? wholeRate)" :progressive="active?.progressive ?? false"
        :loop-label="loopLabel(looped)" :is-chained="isChained" @change="setSpeed" @close="setMode('play')"
      />

      <template v-else-if="mode === 'cut'">
        <CutPanel
          v-if="active" class="side" :section="active" :count="sections.length" :lead-in-sec="piece.leadInSec"
          @rename="rename" @nudge="nudge" @remove="removeActive" @lead-in="setLeadIn"
        />
        <p v-else class="side hint">Touche une section dans la frise pour la modifier.</p>
        <CutBar
          class="bar" :sections="sections" :active-id="active?.id ?? null" :current-sec="currentSec"
          :duration-sec="durationSec" :is-playing="isPlaying" :is-ready="isReady" :can-cut="canCut" :can-undo="canUndo"
          @command="onCommand" @edit-at="editAt" @cut="cut" @undo="undo" @done="setMode('play')"
        />
      </template>

      <p v-if="error" class="error" role="alert">{{ error }}</p>
    </div></div>

    <SessionSummary
      v-if="mode === 'summary'" class="summary-panel" :piece="piece" :sections="sections"
      :turns="sessionTurns" :played-ids="playedIds" :seconds="sessionSec" @resume="setMode('play')" @save="saveSummary"
    />
  </main>
</template>

<style scoped>
.practice {
  position: fixed; inset: 0; background: var(--stage); color: var(--light);
  padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);
}
.frame { height: 100%; container-type: size; }
.layout { position: relative; height: 100%; display: grid; }

/* L'iframe garde la même place dans le DOM : la déplacer la rechargerait. */
.stage { grid-area: stage; display: grid; place-items: center; min-width: 0; min-height: 0; }
.video { width: 100%; aspect-ratio: 16 / 9; background: #10131c; }
.video :deep(iframe) { display: block; width: 100%; height: 100%; border: 0; }
.side { grid-area: side; min-width: 0; min-height: 0; padding: 8px; }
.side.play { display: grid; grid-template-columns: 48px minmax(0, 1fr); gap: 8px; }
.bar { grid-area: bar; }
.hint { padding: 16px; font-size: 16px; line-height: 1.4; color: var(--light-muted); }
.error {
  position: absolute; left: 12px; bottom: 12px; max-width: min(520px, calc(100% - 24px));
  padding: 12px 14px; background: var(--light); color: var(--ink); line-height: 1.4;
}

/* Paysage : la vidéo prend toute la hauteur, sauf si les commandes manquent de place. */
.layout { grid-template: 'stage side' 100% / min(100cqw - 176px, 100cqh * 16 / 9) minmax(0, 1fr); }
.cut .layout { grid-template: 'stage side' minmax(0, 1fr) 'bar bar' 136px / min(54cqw, (100cqh - 136px) * 16 / 9) minmax(0, 1fr); }
@media (min-width: 1100px) {
  .practice:not(.cut) .side { max-width: 320px; }
}
@media (orientation: portrait) {
  .layout { grid-template: 'stage' auto 'side' minmax(0, 1fr) / 100%; }
  .cut .layout { grid-template: 'stage' auto 'side' minmax(0, 1fr) 'bar' 196px / 100%; }
}
.summary .layout { visibility: hidden; }
.summary-panel { position: absolute; inset: 0; }
</style>
