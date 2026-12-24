<script setup lang="ts">
import { computed, onMounted, shallowRef } from 'vue'
import type { Piece } from '../../domain/piece'
import { startOfWeek, type PracticeSession } from '../../domain/practiceSession'
import { describeSections } from '../../domain/sections'
import { pieces, sessions } from '../../infrastructure/storage'
import AppIcon from '../../ui/AppIcon.vue'
import SectionStrip from '../../ui/SectionStrip.vue'
import { enterImmersive } from '../practice/immersive'
import BackupPanel from './BackupPanel.vue'
import WeekChart from './WeekChart.vue'

const list = shallowRef<Piece[] | null>(null)
const week = shallowRef<PracticeSession[]>([])

onMounted(load)

async function load() {
  const [allPieces, weekSessions] = await Promise.all([
    pieces.list(),
    sessions.listSince(startOfWeek(new Date()).getTime()),
  ])
  week.value = weekSessions
  list.value = allPieces
}

const current = computed(() => list.value?.[0])
const others = computed(() => list.value?.slice(1) ?? [])
const resumeLabel = computed(() => {
  const piece = current.value
  if (!piece?.lastSectionId) return piece?.lastPracticedAt ? 'Reprendre' : 'Commencer'
  const section = describeSections(piece.sections, piece.durationSec).find((s) => s.id === piece.lastSectionId)
  return section && piece.sections.length > 1 ? `Reprendre à la section ${section.letter}` : 'Reprendre'
})
/** Un titre court occupe toute la largeur, un titre long reste sur quelques lignes. */
const titleSize = computed(() => {
  const length = current.value?.title.length ?? 0
  return length <= 12 ? 'xl' : length <= 24 ? 'l' : 'm'
})
</script>

<template>
  <main v-if="list" class="library">
    <template v-if="current">
      <section class="current" :data-color="current.color">
        <RouterLink :to="{ name: 'piece', params: { id: current.id } }" class="head">
          <p>{{ current.source }}</p>
          <h1 class="title" :class="titleSize">{{ current.title }}</h1>
          <SectionStrip class="overview" :piece="current" letters />
        </RouterLink>
        <RouterLink :to="{ name: 'practice', params: { id: current.id } }" class="btn solid" @click="enterImmersive">
          <AppIcon name="play" :size="22" />{{ resumeLabel }}
        </RouterLink>
      </section>
      <ul>
        <li v-for="p in others" :key="p.id" :data-color="p.color">
          <RouterLink :to="{ name: 'piece', params: { id: p.id } }" class="spine">
            <span class="text"><strong class="title">{{ p.title }}</strong><span>{{ p.source }}</span></span>
            <SectionStrip class="small" :piece="p" />
          </RouterLink>
        </li>
      </ul>
    </template>
    <section v-else class="empty">
      <h1 class="title l">Ajoute ton premier morceau</h1>
      <p>Colle le lien d'une vidéo YouTube, puis découpe-la en sections à travailler une par une.</p>
    </section>

    <section class="foot">
      <WeekChart v-if="current" :sessions="week" />
      <RouterLink :to="{ name: 'add' }" class="btn" :class="{ solid: !current }">
        <AppIcon name="plus" />Ajouter un morceau
      </RouterLink>
      <BackupPanel :piece-count="list.length" @restored="load" />
    </section>
  </main>
</template>

<style scoped>
.library { container-type: inline-size; max-width: 520px; min-height: 100dvh; margin: 0 auto; }
.current { padding: calc(28px + env(safe-area-inset-top)) 20px 20px; background: var(--piece); }
.head { display: block; }
.head p { font-size: 17px; line-height: 22px; }
h1 { margin-top: 4px; }
.xl { font-size: min(17.3cqi, 88px); line-height: 0.95; }
.l { font-size: min(13cqi, 66px); line-height: 1; }
.m { font-size: min(9.5cqi, 48px); line-height: 1.05; }
.overview { height: 76px; margin-top: 28px; font-size: 20px; }
.current .btn { margin-top: 16px; }
li { background: var(--piece); border-top: 2px solid var(--day); }
.spine { display: flex; align-items: center; gap: 16px; min-height: 92px; padding: 12px 20px; }
.text { flex: 1; min-width: 0; font-size: 15px; line-height: 20px; }
.text strong { display: block; font-size: 23px; line-height: 28px; font-weight: 650; font-stretch: 88%; letter-spacing: 0; }
.small { width: 112px; height: 28px; flex: none; }
.foot { padding: 20px 20px calc(28px + env(safe-area-inset-bottom)); }
.empty { padding: calc(64px + env(safe-area-inset-top)) 20px 12px; }
.empty p { margin-top: 16px; font-size: 18px; line-height: 26px; }
</style>
