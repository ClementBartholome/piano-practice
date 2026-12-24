<script setup lang="ts">
import { computed, onMounted, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { formatAgo, formatDuration, formatMonth, plural } from '../../domain/format'
import type { Piece } from '../../domain/piece'
import { startOfWeek, totalSec, type PracticeSession } from '../../domain/practiceSession'
import { countByShelf, isLearned, mainAction, matchesSearch, previewShelf, SHELF_LABELS, shelve, type Shelf } from '../../domain/repertoire'
import { applyUpdate, canInstall, install, updateReady } from '../../infrastructure/pwa'
import { pieces, sessions } from '../../infrastructure/storage'
import AppIcon from '../../ui/AppIcon.vue'
import SectionStrip from '../../ui/SectionStrip.vue'
import { titleSize } from '../../ui/titleSize'
import { enterImmersive } from '../practice/immersive'
import BackupPanel from './BackupPanel.vue'
import WeekChart from './WeekChart.vue'

/** En dessous, tout tient à l'écran : chercher ou filtrer serait plus long que regarder. */
const TOOLS_FROM = 6
const SHELVES = Object.keys(SHELF_LABELS) as Shelf[]

const route = useRoute()
const router = useRouter()
const now = Date.now()
const list = shallowRef<Piece[] | null>(null)
const history = shallowRef<PracticeSession[]>([])

onMounted(load)

async function load() {
  const [allPieces, allSessions] = await Promise.all([pieces.list(), sessions.listSince(0)])
  history.value = allSessions
  list.value = allPieces
}

const current = computed(() => list.value?.[0])
const main = computed(() => current.value && mainAction(current.value, now))
const week = computed(() => {
  const monday = startOfWeek(new Date()).getTime()
  return history.value.filter((s) => s.startedAt >= monday)
})

const hasTools = computed(() => (list.value?.length ?? 0) >= TOOLS_FROM)
const counts = computed(() => countByShelf(list.value ?? [], now))
const summary = computed(() => {
  const learned = plural(counts.value.learned + counts.value.review, 'morceau appris', 'morceaux appris')
  const seconds = totalSec(history.value)
  return `${learned} sur ${list.value?.length}${seconds ? `, ${formatDuration(seconds)} de pratique` : ''}`
})

// Recherche et rayon sont dans l'adresse, pour les retrouver en revenant d'une fiche.
const query = ref(typeof route.query.q === 'string' ? route.query.q : '')
watch(query, (q) => void router.replace({ query: q ? { q } : {} }))
const isSearching = computed(() => hasTools.value && query.value.trim() !== '')
const onlyShelf = computed(() => (hasTools.value && SHELVES.find((shelf) => shelf === route.query.rayon)) || null)

/** Montre un seul rayon, ou tous s'il était déjà choisi. Le geste retour ramène à la bibliothèque entière. */
function toggleShelf(shelf: Shelf) {
  void router.push({ query: onlyShelf.value === shelf ? {} : { rayon: shelf }, replace: onlyShelf.value !== null })
}

const found = computed(() => list.value?.filter((p) => matchesSearch(p, query.value)) ?? [])
const shelves = computed(() => {
  const all = list.value ?? []
  if (isSearching.value) return found.value.length ? [{ shelf: null, pieces: found.value, more: false }] : []
  if (onlyShelf.value) return shelve(all, now).filter((s) => s.shelf === onlyShelf.value).map((s) => ({ ...s, more: false }))
  return shelve(all.slice(1), now).map(({ shelf, pieces }) => {
    const shown = previewShelf(shelf, pieces)
    return { shelf, pieces: shown, more: shown.length < pieces.length }
  })
})
</script>

<template>
  <main v-if="list" class="library night" :class="{ plain: isSearching || onlyShelf }">
    <p v-if="updateReady" class="update" role="status">
      Une nouvelle version est prête.<button type="button" class="pix-btn ink btn" @click="applyUpdate">Mettre à jour</button>
    </p>
    <template v-if="current">
      <section v-if="main && !isSearching && !onlyShelf" class="pix-win piece current on-night" :data-color="current.color">
        <RouterLink :to="{ name: 'piece', params: { id: current.id } }" class="head">
          <p>{{ current.source }}</p>
          <h1 class="title" :class="titleSize(current.title)">{{ current.title }}</h1>
          <SectionStrip class="overview" :piece="current" letters :resumed-id="main.resumedId" />
        </RouterLink>
        <RouterLink
          :to="{ name: 'practice', params: { id: current.id }, query: main.wholePiece ? { section: 'toutes' } : {} }"
          class="pix-btn piece btn" @click="enterImmersive"
        >
          <AppIcon name="play" />{{ main.label }}
        </RouterLink>
      </section>
      <template v-if="hasTools">
        <p v-if="!isSearching && !onlyShelf" class="summary">{{ summary }}</p>
        <div class="tools">
          <div class="bar">
            <label class="pix-btn search">
              <AppIcon name="search" />
              <input v-model="query" type="search" placeholder="Chercher un morceau" aria-label="Chercher un morceau" autocomplete="off" enterkeyhint="search" />
              <button v-if="query" type="button" class="clear" aria-label="Effacer la recherche" @click="query = ''"><AppIcon name="close" /></button>
            </label>
            <RouterLink :to="{ name: 'add' }" class="pix-btn btn add" aria-label="Ajouter un morceau"><AppIcon name="plus" /></RouterLink>
          </div>
          <div v-if="!isSearching" class="cases" role="group" aria-label="Rayons">
            <button
              v-for="shelf in SHELVES" :key="shelf" type="button" class="pix-btn case" :aria-pressed="shelf === onlyShelf"
              :disabled="!counts[shelf] && shelf !== onlyShelf" @click="toggleShelf(shelf)"
            ><b>{{ counts[shelf] }}</b>{{ shelf === 'paused' ? 'De côté' : SHELF_LABELS[shelf] }}</button>
          </div>
        </div>
        <p v-if="isSearching" class="summary" role="status">
          {{ found.length ? plural(found.length, 'morceau', 'morceaux') : `Aucun morceau pour « ${query.trim()} »` }}
        </p>
      </template>
      <section v-for="{ shelf, pieces: shown, more } in shelves" :key="shelf ?? ''" class="pix-win shelf">
        <h2 v-if="shelf" class="title"><AppIcon name="note" />{{ SHELF_LABELS[shelf] }}</h2>
        <ul>
          <li v-for="p in shown" :key="p.id" :data-color="p.color">
            <RouterLink :to="{ name: 'piece', params: { id: p.id } }" class="row">
              <span class="text"><strong class="title">{{ p.title }}</strong><span class="source">{{ p.source }}</span></span>
              <span v-if="isLearned(p)" class="state">
                <span class="ago">{{ p.lastPracticedAt ? formatAgo(p.lastPracticedAt, now) : 'jamais joué' }}</span>
                <span v-if="p.learnedAt">appris {{ formatMonth(p.learnedAt, 'short') }}</span>
              </span>
              <span v-else class="state on-night">
                <SectionStrip class="small" :piece="p" />
                <span>{{ p.lastPracticedAt ? formatAgo(p.lastPracticedAt, now) : 'jamais joué' }}</span>
              </span>
            </RouterLink>
          </li>
        </ul>
        <button v-if="shelf && more" type="button" class="more" @click="toggleShelf(shelf)">
          Voir les {{ counts[shelf] }} « {{ SHELF_LABELS[shelf] }} »
        </button>
      </section>
    </template>
    <section v-else class="empty">
      <h1 class="title l">Ajoute ton premier morceau</h1>
      <p>Colle le lien d'une vidéo YouTube, puis découpe-la en sections à travailler une par une.</p>
    </section>

    <section v-if="!isSearching && !onlyShelf" class="foot">
      <WeekChart v-if="current" :sessions="week" />
      <RouterLink :to="{ name: 'add' }" class="pix-btn btn" :class="{ piece: !current }">
        <AppIcon name="plus" />Ajouter un morceau
      </RouterLink>
      <button v-if="canInstall" type="button" class="pix-btn btn" @click="install">
        <AppIcon name="install" />Installer l'app
      </button>
      <BackupPanel :piece-count="list.length" @restored="load" />
    </section>
  </main>
</template>

<style scoped>
.library { display: flex; flex-direction: column; gap: var(--s3); padding-top: calc(8px + env(safe-area-inset-top)); }
/* Sans l'entête, le bloc collant touche le haut : son fond uni se verrait sur le dégradé. */
.plain { background-image: none; }
.plain, .library:has(> .update) { padding-top: 0; }

.head { display: block; font-size: 16px; line-height: 22px; }
.head > p { color: var(--mist); }
h1 { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; line-clamp: 3; overflow: hidden; }
.overview { height: 40px; margin-bottom: var(--s2); }
.overview:not(.marked) { margin-top: var(--s2); }

.summary { margin-bottom: calc(var(--s2) * -1); padding: 0 var(--inset); font-size: 15px; line-height: 20px; color: var(--mist); }
.tools { display: grid; grid-template-columns: 100%; gap: var(--s2); margin: -8px 0; padding: 8px 0; background: var(--night); }
.plain .tools { margin-top: 0; padding-top: calc(8px + env(safe-area-inset-top)); }
@media (min-height: 500px) {
  .tools { position: sticky; top: 0; z-index: 1; }
}
.bar { display: flex; gap: var(--s2); }
.search { flex: 1; min-width: 0; display: flex; align-items: center; gap: 10px; height: 52px; padding-left: 14px; cursor: text; }
.search:focus-within { outline: 3px solid; outline-offset: -7px; }
.search input { flex: 1; min-width: 0; height: 100%; padding: 0; border: 0; background: none; font-size: 17px; outline: none; }
.search input::placeholder { color: var(--muted); opacity: 1; }
.search input::-webkit-search-cancel-button { display: none; }
.clear { display: grid; place-items: center; width: 48px; height: 48px; flex: none; }
.clear:focus-visible { outline-offset: -10px; }
.add { width: 56px; min-height: 52px; padding: 0; }
.cases { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: var(--s2); }
.case { height: 58px; padding-bottom: 4px; font-size: 13px; line-height: 16px; font-weight: 600; white-space: nowrap; }
.case b { display: block; font: 400 27px/24px var(--font-pixel); }

/* Les fenêtres à liste : les lignes apportent les 4 px restants. */
.shelf { padding: calc(var(--u) * 2 + var(--s1)) calc(var(--u) * 5 + var(--s1)); }
h2 { display: flex; align-items: center; gap: var(--s2); padding: 0 var(--s1) var(--s1); color: var(--gold-text); }
li, .more { border-top: 2px solid var(--night-line); }
ul:first-child li:first-child { border-top: 0; }
.row { display: flex; align-items: center; gap: var(--s2); min-height: 64px; padding: 6px var(--s1); font-size: 14px; line-height: 18px; color: var(--mist); }
.row:focus-visible, .more:focus-visible { outline-offset: -3px; }
/* La tranche de la partition : la couleur du morceau, même sans bande d'avancement. */
.row::before { content: ''; align-self: stretch; width: calc(var(--u) * 2); flex: none; background: var(--piece); }
.text { flex: 1; min-width: 0; }
.text strong { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; overflow: hidden; color: var(--paper); }
.source { display: block; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.state { flex: none; width: 118px; }
.state > span { display: block; }
.small { height: 18px; margin-bottom: 5px; }
.ago { font: 400 22px/22px var(--font-pixel); color: #fff; }
.more { width: 100%; height: 52px; color: var(--paper); font-size: 16px; font-weight: 600; text-decoration: underline; }

.update {
  display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-inline: -8px;
  padding: calc(8px + env(safe-area-inset-top)) 12px 11px; background: var(--paper); box-shadow: inset 0 calc(var(--u) * -3) 0 var(--gold-sh);
  color: var(--ink); font-size: 16px; line-height: 21px;
}
.update .btn { width: auto; min-height: 48px; flex: none; font-size: 22px; }
.foot { display: grid; gap: var(--s2); padding-bottom: calc(24px + env(safe-area-inset-bottom)); }
.foot > .week { margin-bottom: var(--s2); padding-inline: var(--inset); }
.empty { padding: 56px 8px 0; }
.empty p { margin-top: 14px; font-size: 18px; line-height: 26px; color: var(--mist); }
</style>
