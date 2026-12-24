<script setup lang="ts">
import { computed, onMounted, ref, shallowRef } from 'vue'
import { useRouter } from 'vue-router'
import { capitalize, formatAgo, formatDuration, formatMonth, formatTime, plural } from '../../domain/format'
import { STATUS_LABELS, type Piece } from '../../domain/piece'
import { totalSec, totalTurns, type PracticeSession } from '../../domain/practiceSession'
import { needsRefresh, resumeLabel } from '../../domain/repertoire'
import { describeSections, patchSection, type SectionView } from '../../domain/sections'
import { pieces, sessions } from '../../infrastructure/storage'
import AppIcon from '../../ui/AppIcon.vue'
import { enterImmersive } from '../practice/immersive'

const props = defineProps<{ id: string }>()
const router = useRouter()
const piece = shallowRef<Piece | null>(null)
const history = shallowRef<PracticeSession[]>([])

onMounted(async () => {
  const found = await pieces.get(props.id)
  if (!found) return router.replace({ name: 'library' })
  history.value = await sessions.listByPiece(props.id)
  piece.value = found
})

const views = computed(() => (piece.value ? describeSections(piece.value.sections, piece.value.durationSec) : []))
const now = Date.now()
/** Vieux morceau : on propose d'abord de le rejouer en entier pour voir ce qui tient. */
const refresh = computed(() => piece.value !== null && needsRefresh(piece.value, now))
const practice = computed(() =>
  history.value.length
    ? `${capitalize(formatDuration(totalSec(history.value)))} de pratique en ${plural(history.value.length, 'séance')}`
    : 'Pas encore travaillé',
)
const dates = computed(() => {
  const { lastPracticedAt, learnedAt } = piece.value ?? {}
  return capitalize([
    learnedAt && `appris en ${formatMonth(learnedAt)}`,
    lastPracticedAt && `joué ${formatAgo(lastPracticedAt, now)}`,
  ].filter(Boolean).join(', '))
})

const practiceLink = (query: Record<string, string> = {}) => ({ name: 'practice', params: { id: props.id }, query })

function progress(s: SectionView): string {
  const turns = totalTurns(history.value, s.id)
  return turns ? `${STATUS_LABELS[s.status]}, ${plural(turns, 'tour')}` : STATUS_LABELS[s.status]
}

// --- Renommer une section
const renameDialog = ref<HTMLDialogElement | null>(null)
const renamed = shallowRef<SectionView | null>(null)
const newName = ref('')

function openRename(section: SectionView) {
  renamed.value = section
  newName.value = section.name
  renameDialog.value?.showModal()
}

async function saveName() {
  if (!piece.value || !renamed.value) return
  const sections = patchSection(piece.value.sections, renamed.value.id, { name: newName.value.trim() })
  const next = { ...piece.value, sections }
  await pieces.save(next)
  piece.value = next
  renameDialog.value?.close()
}
</script>

<template>
  <main v-if="piece" class="piece" :data-color="piece.color">
    <nav>
      <RouterLink :to="{ name: 'library' }" class="btn bare" aria-label="Retour aux morceaux"><AppIcon name="back" :size="26" /></RouterLink>
      <RouterLink :to="{ name: 'edit', params: { id } }" class="btn bare push"><AppIcon name="edit" :size="22" />Modifier</RouterLink>
      <RouterLink :to="practiceLink({ mode: 'decouper' })" class="btn bare" @click="enterImmersive"><AppIcon name="cut" />Découper</RouterLink>
    </nav>
    <h1 class="title">{{ piece.title }}</h1>
    <p>{{ [piece.source, piece.channel && `vidéo de ${piece.channel}`].filter(Boolean).join(', ') }}</p>
    <p>{{ practice }}</p>
    <p v-if="dates">{{ dates }}</p>

    <ul>
      <li v-for="s in views" :key="s.id" class="line">
        <RouterLink
          :to="practiceLink({ section: s.id })" class="row"
          :style="{ minHeight: `${Math.min(110, 60 + (s.endSec - s.startSec) * 0.7)}px` }" @click="enterImmersive"
        >
          <span class="mark" :class="`status-${s.status}`"><span class="letter">{{ s.letter }}</span></span>
          <span class="text"><strong>{{ s.name || (views.length > 1 ? `Section ${s.letter}` : 'Morceau entier') }}</strong><span>{{ progress(s) }}</span></span>
          <span>{{ formatTime(s.startSec) }}</span>
        </RouterLink>
        <button v-if="views.length > 1" type="button" class="rename" :aria-label="`Renommer la section ${s.letter}`" @click="openRename(s)">
          <AppIcon name="edit" :size="22" />
        </button>
      </li>
    </ul>
    <p v-if="views.length === 1" class="tip">Découpe la vidéo en sections pour les travailler une par une.</p>

    <div v-if="refresh" class="actions">
      <p>Rejoue-le en entier, puis note ce qui tient encore.</p>
      <RouterLink :to="practiceLink()" class="btn outline" @click="enterImmersive">{{ resumeLabel(piece) }}</RouterLink>
      <RouterLink :to="practiceLink({ section: 'toutes' })" class="btn solid" @click="enterImmersive"><AppIcon name="play" :size="22" />Remise en route</RouterLink>
    </div>
    <div v-else class="actions">
      <RouterLink v-if="views.length > 1" :to="practiceLink({ section: 'toutes' })" class="btn outline" @click="enterImmersive">Jouer le morceau en entier</RouterLink>
      <RouterLink v-else :to="practiceLink({ mode: 'decouper' })" class="btn outline" @click="enterImmersive"><AppIcon name="cut" />Découper en sections</RouterLink>
      <RouterLink :to="practiceLink()" class="btn solid" @click="enterImmersive"><AppIcon name="play" :size="22" />{{ resumeLabel(piece) }}</RouterLink>
    </div>

    <dialog ref="renameDialog" aria-labelledby="rename-title">
      <form @submit.prevent="saveName">
        <h2 id="rename-title">Nom de la section {{ renamed?.letter }}</h2>
        <input
          v-model="newName" class="name" maxlength="30" autocomplete="off" enterkeyhint="done" autofocus
          aria-labelledby="rename-title" placeholder="Refrain, pont…"
        />
        <div class="choices">
          <button type="submit" class="btn solid">Enregistrer</button>
          <button type="button" class="btn outline" @click="renameDialog?.close()">Annuler</button>
        </div>
      </form>
    </dialog>
  </main>
</template>

<style scoped>
.piece {
  display: flex; flex-direction: column; max-width: 520px; min-height: 100dvh; margin: 0 auto;
  padding: calc(12px + env(safe-area-inset-top)) 20px 0; background: var(--piece);
}
nav { display: flex; margin: 0 -12px; }
.push { margin-left: auto; }
h1 { margin: 8px 0; font-size: clamp(38px, 12.8vw, 56px); line-height: 1; }
p { font-size: 17px; line-height: 24px; }
ul { display: flex; flex-direction: column; gap: 4px; margin: 24px 0; }
.line { display: flex; }
.rename { display: grid; place-items: center; width: 48px; min-height: 48px; margin-right: -12px; flex: none; }
.row { flex: 1; min-width: 0; display: flex; align-items: center; gap: 16px; font-size: 16px; }
.mark { display: grid; place-items: center; align-self: stretch; width: 60px; flex: none; border-radius: 4px; font-size: 24px; font-weight: 750; }
.text { flex: 1; min-width: 0; font-size: 15px; line-height: 20px; }
.text strong { display: block; font-size: 21px; line-height: 26px; font-weight: 650; overflow-wrap: anywhere; }
.tip { margin-bottom: 16px; }
.actions {
  position: sticky; bottom: 0; display: grid; gap: 8px; margin: auto -20px 0;
  padding: 12px 20px calc(20px + env(safe-area-inset-bottom)); background: var(--piece);
}
.name { width: 100%; height: 54px; margin-top: 16px; padding: 0 14px; border: 2px solid var(--ink); border-radius: 10px; background: #fff; font-size: 17px; font-weight: 500; }
.name::placeholder { color: var(--day-muted); opacity: 1; }
.choices { display: grid; gap: 8px; margin-top: 16px; }
</style>
