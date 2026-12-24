<script setup lang="ts">
import { ref } from 'vue'
import EditPanel from './EditPanel.vue'
import PlayPanel from './PlayPanel.vue'
import SectionTimeline from './SectionTimeline.vue'
import { useKeyboardCommands } from './useKeyboardCommands'
import { usePractice } from './usePractice'

const props = defineProps<{ videoId: string }>()
const container = ref<HTMLElement | null>(null)
const mode = ref<'play' | 'edit'>('play')

const {
  active, currentSec, durationSec, error, isPlaying, isReady, leadInSec, loopEnabled,
  notice, pendingStart, rate, rates, sections, title,
  dispatch, nudge, removeActive, rename, seek, select, setLeadIn,
} = usePractice(props.videoId, container)
useKeyboardCommands(dispatch)

const canFullscreen = document.fullscreenEnabled
function toggleFullscreen() {
  const done = document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen()
  done.catch(() => {}) // refus du navigateur : l'app reste utilisable telle quelle
}
</script>

<template>
  <main class="practice">
    <h1 class="sr-only">{{ title || 'Entraînement' }}</h1>
    <section class="stage">
      <div ref="container" class="video" />
      <p v-if="error" class="error" role="alert">{{ error }}</p>
    </section>

    <SectionTimeline
      class="bar"
      :sections="sections" :active-id="active?.id ?? null" :current-sec="currentSec"
      :duration-sec="durationSec" :pending-start="pendingStart"
      @seek="seek" @select="select"
    />

    <aside class="panel">
      <nav>
        <a href="#" aria-label="Retour aux morceaux">←</a>
        <button type="button" :aria-pressed="mode === 'play'" @click="mode = 'play'">Jouer</button>
        <button type="button" :aria-pressed="mode === 'edit'" @click="mode = 'edit'">Découper</button>
        <button v-if="canFullscreen" type="button" aria-label="Plein écran" @click="toggleFullscreen">⛶</button>
      </nav>
      <fieldset class="body" :disabled="!isReady">
        <PlayPanel
          v-if="mode === 'play'"
          :is-playing="isPlaying" :loop-enabled="loopEnabled" :has-active="active !== null"
          :has-sections="sections.length > 0" :rate="rate" :rates="rates"
          @command="dispatch"
        />
        <EditPanel
          v-else
          :active="active" :pending-start="pendingStart" :notice="notice" :lead-in-sec="leadInSec"
          @command="dispatch" @nudge="nudge" @rename="rename" @remove="removeActive" @lead-in="setLeadIn"
        />
      </fieldset>
    </aside>
  </main>
</template>

<style scoped>
.practice {
  display: grid; height: 100dvh;
  grid-template: 'stage panel' minmax(0, 1fr) 'bar panel' 44px / minmax(0, 1fr) clamp(212px, 28vw, 300px);
}
.stage { grid-area: stage; position: relative; display: grid; place-items: center; min-height: 0; background: #000; container-type: size; }
.video { width: min(100cqw, 100cqh * 16 / 9); aspect-ratio: 16 / 9; }
.video :deep(iframe) { display: block; width: 100%; height: 100%; border: 0; }
.error { position: absolute; inset: auto 16px 16px; margin: 0; padding: 12px 14px; border-radius: 6px; background: var(--ivory); color: var(--ink); }
.bar { grid-area: bar; }
.panel { grid-area: panel; display: flex; flex-direction: column; gap: 6px; min-height: 0; padding: 6px 8px 8px; background: var(--panel); }
nav { display: flex; gap: 2px; }
nav > * {
  display: grid; place-items: center; flex: 1 1 auto; min-height: 40px; min-width: 36px; padding: 0 6px;
  border: 0; border-bottom: 2px solid transparent; background: none; color: var(--muted);
  font-size: 14px; font-weight: 600; text-decoration: none;
}
nav > [aria-pressed='true'] { color: var(--ivory); border-color: var(--felt); }
.body { flex: 1; min-height: 0; min-width: 0; margin: 0; padding: 0; border: 0; overflow-y: auto; }

@media (orientation: portrait) {
  .practice { grid-template: 'stage' auto 'bar' 44px 'panel' minmax(0, 1fr) / 100%; }
  .stage { container-type: inline-size; }
  .video { width: 100%; }
}
</style>
