<script setup lang="ts">
import { computed, onMounted, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { formatAgo } from '../../domain/format'
import type { Piece } from '../../domain/piece'
import { startOfWeek, type PracticeSession } from '../../domain/practiceSession'
import { mainAction, matchesSearch, SHELF_LABELS, shelfOf, type Shelf } from '../../domain/repertoire'
import { applyUpdate, canInstall, install, updateReady } from '../../infrastructure/pwa'
import { pieces, sessions } from '../../infrastructure/storage'
import AppIcon from '../../ui/AppIcon.vue'
import SectionStrip from '../../ui/SectionStrip.vue'
import { enterImmersive } from '../practice/immersive'
import BackupPanel from './BackupPanel.vue'
import WeekChart from './WeekChart.vue'

/** En dessous, tout tient à l'écran : chercher serait plus long que regarder. */
const SEARCH_FROM = 6

const route = useRoute()
const router = useRouter()
const now = Date.now()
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
const main = computed(() => current.value && mainAction(current.value, now))
// Dans l'adresse, pour retrouver ses résultats en revenant d'une fiche.
const query = ref(typeof route.query.q === 'string' ? route.query.q : '')
watch(query, (q) => void router.replace({ query: q ? { q } : {} }))
const isSearching = computed(() => query.value.trim() !== '')

const shelves = computed(() => {
  const all = list.value ?? []
  if (isSearching.value) {
    const found = all.filter((p) => matchesSearch(p, query.value))
    return [{ key: 'found', label: found.length ? '' : `Aucun morceau pour « ${query.value.trim()} »`, pieces: found }]
  }
  const others = all.slice(1)
  return (Object.keys(SHELF_LABELS) as Shelf[])
    .map((key) => ({ key, label: SHELF_LABELS[key], pieces: others.filter((p) => shelfOf(p, now) === key) }))
    .filter((shelf) => shelf.pieces.length > 0)
})
/** Un titre court occupe toute la largeur, un titre long reste sur quelques lignes. */
const titleSize = computed(() => {
  const length = current.value?.title.length ?? 0
  return length <= 12 ? 'xl' : length <= 24 ? 'l' : 'm'
})
</script>

<template>
  <main v-if="list" class="library">
    <p v-if="updateReady" class="update" role="status">
      Une nouvelle version est prête.<button type="button" class="btn" @click="applyUpdate">Mettre à jour</button>
    </p>
    <template v-if="current">
      <section v-if="main && !isSearching" class="current" :data-color="current.color">
        <RouterLink :to="{ name: 'piece', params: { id: current.id } }" class="head">
          <p>{{ current.source }}</p>
          <h1 class="title" :class="titleSize">{{ current.title }}</h1>
          <SectionStrip class="overview" :piece="current" letters />
        </RouterLink>
        <RouterLink
          :to="{ name: 'practice', params: { id: current.id }, query: main.wholePiece ? { section: 'toutes' } : {} }"
          class="btn solid" @click="enterImmersive"
        >
          <AppIcon name="play" :size="22" />{{ main.label }}
        </RouterLink>
      </section>
      <div v-if="list.length >= SEARCH_FROM" class="tools">
        <label class="search">
          <AppIcon name="search" />
          <input v-model="query" type="search" placeholder="Chercher un morceau" aria-label="Chercher un morceau" autocomplete="off" enterkeyhint="search" />
        </label>
        <RouterLink :to="{ name: 'add' }" class="btn" aria-label="Ajouter un morceau"><AppIcon name="plus" /></RouterLink>
      </div>
      <section v-for="shelf in shelves" :key="shelf.key">
        <h2 v-if="shelf.label" class="shelf" :role="isSearching ? 'status' : undefined">{{ shelf.label }}</h2>
        <ul>
          <li v-for="p in shelf.pieces" :key="p.id" :data-color="p.color">
            <RouterLink :to="{ name: 'piece', params: { id: p.id } }" class="spine">
              <span class="text"><strong class="title">{{ p.title }}</strong><span>{{ p.source }}</span></span>
              <span class="state">
                <SectionStrip class="small" :piece="p" />
                <span>{{ p.lastPracticedAt ? formatAgo(p.lastPracticedAt, now) : 'jamais joué' }}</span>
              </span>
            </RouterLink>
          </li>
        </ul>
      </section>
    </template>
    <section v-else class="empty">
      <h1 class="title l">Ajoute ton premier morceau</h1>
      <p>Colle le lien d'une vidéo YouTube, puis découpe-la en sections à travailler une par une.</p>
    </section>

    <section v-if="!isSearching" class="foot">
      <WeekChart v-if="current" :sessions="week" />
      <RouterLink :to="{ name: 'add' }" class="btn" :class="{ solid: !current }">
        <AppIcon name="plus" />Ajouter un morceau
      </RouterLink>
      <button v-if="canInstall" type="button" class="btn install" @click="install">
        <AppIcon name="install" />Installer l'app
      </button>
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
.state { flex: none; width: 120px; font-size: 14px; line-height: 18px; }
.small { height: 28px; margin-bottom: 5px; }
.shelf { padding: 22px 20px 10px; font-size: 17px; line-height: 22px; font-weight: 600; }
.tools { display: flex; gap: 8px; padding: calc(16px + env(safe-area-inset-top)) 20px 0; }
.current + .tools { padding-top: 16px; }
.tools + section > ul:first-child { margin-top: 16px; }
.search { flex: 1; display: flex; align-items: center; gap: 10px; min-width: 0; height: 56px; padding: 0 14px; border-radius: 10px; background: #fff; }
.search:focus-within { outline: 3px solid var(--ink); outline-offset: 2px; }
.search input { flex: 1; min-width: 0; height: 100%; padding: 0; border: 0; background: none; font-size: 17px; outline: none; }
.search input::placeholder { color: var(--day-muted); opacity: 1; }
.update {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: calc(10px + env(safe-area-inset-top)) 20px 10px; background: var(--ink); color: #fff; font-size: 16px; line-height: 21px;
}
.update .btn { min-height: 48px; flex: none; color: var(--ink); font-size: 16px; }
.install { width: 100%; margin-top: 8px; }
.foot { padding: 20px 20px calc(28px + env(safe-area-inset-bottom)); }
.empty { padding: calc(64px + env(safe-area-inset-top)) 20px 12px; }
.empty p { margin-top: 16px; font-size: 18px; line-height: 26px; }
</style>
