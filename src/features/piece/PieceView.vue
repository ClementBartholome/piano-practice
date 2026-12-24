<script setup lang="ts">
import { computed, onMounted, shallowRef } from 'vue'
import { useRouter } from 'vue-router'
import { capitalize, formatDuration, formatTime, plural } from '../../domain/format'
import { STATUS_LABELS, type Piece } from '../../domain/piece'
import { totalSec, totalTurns, type PracticeSession } from '../../domain/practiceSession'
import { describeSections, type SectionView } from '../../domain/sections'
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
const last = computed(() => views.value.find((s) => s.id === piece.value?.lastSectionId))
const practice = computed(() =>
  history.value.length
    ? `${capitalize(formatDuration(totalSec(history.value)))} de pratique en ${plural(history.value.length, 'séance')}`
    : 'Pas encore travaillé',
)
const mainLabel = computed(() => {
  if (!last.value) return history.value.length ? 'Reprendre' : 'Commencer'
  return views.value.length > 1 ? `Reprendre à la section ${last.value.letter}` : 'Reprendre'
})

const practiceLink = (query: Record<string, string> = {}) => ({ name: 'practice', params: { id: props.id }, query })

function progress(s: SectionView): string {
  const turns = totalTurns(history.value, s.id)
  return turns ? `${STATUS_LABELS[s.status]}, ${plural(turns, 'tour')}` : STATUS_LABELS[s.status]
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

    <ul>
      <li v-for="s in views" :key="s.id">
        <RouterLink
          :to="practiceLink({ section: s.id })" class="row"
          :style="{ minHeight: `${Math.min(110, 60 + (s.endSec - s.startSec) * 0.7)}px` }" @click="enterImmersive"
        >
          <span class="mark" :class="`status-${s.status}`"><span class="letter">{{ s.letter }}</span></span>
          <span class="text"><strong>{{ s.name || (views.length > 1 ? `Section ${s.letter}` : 'Morceau entier') }}</strong><span>{{ progress(s) }}</span></span>
          <span>{{ formatTime(s.startSec) }}</span>
        </RouterLink>
      </li>
    </ul>
    <p v-if="views.length === 1" class="tip">Découpe la vidéo en sections pour les travailler une par une.</p>

    <div class="actions">
      <RouterLink v-if="views.length > 1" :to="practiceLink({ section: 'toutes' })" class="btn outline" @click="enterImmersive">Jouer le morceau en entier</RouterLink>
      <RouterLink v-else :to="practiceLink({ mode: 'decouper' })" class="btn outline" @click="enterImmersive"><AppIcon name="cut" />Découper en sections</RouterLink>
      <RouterLink :to="practiceLink()" class="btn solid" @click="enterImmersive"><AppIcon name="play" :size="22" />{{ mainLabel }}</RouterLink>
    </div>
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
.row { display: flex; align-items: center; gap: 16px; font-size: 16px; }
.mark { display: grid; place-items: center; align-self: stretch; width: 60px; flex: none; border-radius: 4px; font-size: 24px; font-weight: 750; }
.text { flex: 1; min-width: 0; font-size: 15px; line-height: 20px; }
.text strong { display: block; font-size: 21px; line-height: 26px; font-weight: 650; overflow-wrap: anywhere; }
.tip { margin-bottom: 16px; }
.actions {
  position: sticky; bottom: 0; display: grid; gap: 8px; margin: auto -20px 0;
  padding: 12px 20px calc(20px + env(safe-area-inset-bottom)); background: var(--piece);
}
</style>
