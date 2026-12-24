<script setup lang="ts">
import { computed, nextTick, onMounted, ref, shallowRef } from 'vue'
import { useRouter } from 'vue-router'
import { capitalize, formatAgo, formatDuration, formatMonth, formatTime, plural } from '../../domain/format'
import { cleanNote, NOTE_MAX_LENGTH, STATUS_LABELS, type Piece, type SectionStatus } from '../../domain/piece'
import { totalSec, totalTurns, type PracticeSession } from '../../domain/practiceSession'
import { mainAction, resumeLabel, withStatuses } from '../../domain/repertoire'
import { absorberOf, describeSections, patchSection, removeSection, type SectionView } from '../../domain/sections'
import { pieces, sessions } from '../../infrastructure/storage'
import AppIcon from '../../ui/AppIcon.vue'
import { titleSize } from '../../ui/titleSize'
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
const main = computed(() => piece.value && mainAction(piece.value, now))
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

async function save(patch: Partial<Piece>) {
  if (!piece.value) return
  const next = { ...piece.value, ...patch }
  await pieces.save(next)
  piece.value = next
}

// --- Note libre
const noteDialog = ref<HTMLDialogElement | null>(null)
const noteField = ref<HTMLTextAreaElement | null>(null)
const newNote = ref('')

function openNote() {
  newNote.value = piece.value?.note ?? ''
  noteDialog.value?.showModal()
  // Une note existante s'ouvre d'abord pour être lue : le clavier n'apparaît qu'en touchant le texte.
  if (!piece.value?.note) noteField.value?.focus()
}

async function saveNote() {
  await save({ note: cleanNote(newNote.value) })
  noteDialog.value?.close()
}

// --- Noter l'avancement
const STATUSES = Object.keys(STATUS_LABELS) as SectionStatus[]
const statusDialog = ref<HTMLDialogElement | null>(null)
const rated = shallowRef<SectionView | null>(null)

function openStatus(section: SectionView) {
  rated.value = section
  statusDialog.value?.showModal()
}

async function rate(sectionIds: string[], status: SectionStatus) {
  if (!piece.value) return
  const statuses = Object.fromEntries(sectionIds.map((id) => [id, status]))
  await save(withStatuses(piece.value, statuses, Date.now()))
  statusDialog.value?.close()
}

// --- Modifier une section : son nom, ou la supprimer
const sectionDialog = ref<HTMLDialogElement | null>(null)
const keepButton = ref<HTMLButtonElement | null>(null)
const edited = shallowRef<SectionView | null>(null)
const newName = ref('')
const isRemoving = ref(false)
const absorber = computed(() => edited.value && absorberOf(views.value, edited.value.id))

function openSection(section: SectionView) {
  edited.value = section
  newName.value = section.name
  isRemoving.value = false
  sectionDialog.value?.showModal()
}

async function saveName() {
  if (!piece.value || !edited.value) return
  await save({ sections: patchSection(piece.value.sections, edited.value.id, { name: newName.value.trim() }) })
  sectionDialog.value?.close()
}

async function askRemoval() {
  isRemoving.value = true
  await nextTick()
  keepButton.value?.focus()
}

/** Échap ou geste retour pendant la confirmation : on revient au nom en cours de saisie. */
function onSectionCancel(event: Event) {
  if (!isRemoving.value) return
  event.preventDefault()
  isRemoving.value = false
}

async function remove() {
  if (!piece.value || !edited.value) return
  sectionDialog.value?.close()
  await save(removeSection(piece.value, edited.value.id))
}
</script>

<template>
  <main v-if="piece" class="piece" :data-color="piece.color">
    <nav>
      <RouterLink :to="{ name: 'library' }" class="btn bare" aria-label="Retour aux morceaux"><AppIcon name="back" :size="26" /></RouterLink>
      <RouterLink :to="{ name: 'edit', params: { id } }" class="btn bare push"><AppIcon name="edit" :size="22" />Modifier</RouterLink>
      <RouterLink :to="practiceLink({ mode: 'decouper' })" class="btn bare" @click="enterImmersive"><AppIcon name="cut" />Découper</RouterLink>
    </nav>
    <h1 class="title" :class="titleSize(piece.title)">{{ piece.title }}</h1>
    <p>{{ [piece.source, piece.channel && `vidéo de ${piece.channel}`].filter(Boolean).join(', ') }}</p>
    <p>{{ practice }}</p>
    <p v-if="dates">{{ dates }}</p>
    <button v-if="piece.note" type="button" class="note" @click="openNote">
      <span class="sr-only">Modifier la note : </span><span class="excerpt">{{ piece.note }}</span><AppIcon name="edit" :size="22" />
    </button>
    <button v-else type="button" class="btn bare add-note" @click="openNote"><AppIcon name="plus" :size="22" />Ajouter une note</button>

    <ul>
      <li
        v-for="s in views" :key="s.id" class="line"
        :style="{ minHeight: `${Math.min(110, 60 + (s.endSec - s.startSec) * 0.7)}px` }"
      >
        <button
          type="button" class="mark" :class="`status-${s.status}`"
          :aria-label="`Noter l'avancement, ${s.label} : ${STATUS_LABELS[s.status].toLowerCase()}`" @click="openStatus(s)"
        ><span class="letter">{{ s.letter }}</span></button>
        <RouterLink :to="practiceLink({ section: s.id })" class="row" @click="enterImmersive">
          <span class="text"><strong>{{ s.name || (views.length > 1 ? `Section ${s.letter}` : 'Morceau entier') }}</strong><span>{{ progress(s) }}</span></span>
          <span>{{ formatTime(s.startSec) }}</span>
        </RouterLink>
        <button v-if="views.length > 1 || s.name" type="button" class="edit" :aria-label="`Modifier la section ${s.letter}`" @click="openSection(s)">
          <AppIcon name="edit" :size="22" />
        </button>
      </li>
    </ul>
    <p v-if="views.length === 1" class="tip">Découpe la vidéo en sections pour les travailler une par une.</p>

    <div v-if="main?.wholePiece" class="actions">
      <p>Rejoue-le en entier, puis note ce qui tient encore.</p>
      <RouterLink :to="practiceLink()" class="btn outline" @click="enterImmersive">{{ resumeLabel(piece) }}</RouterLink>
      <RouterLink :to="practiceLink({ section: 'toutes' })" class="btn solid" @click="enterImmersive"><AppIcon name="play" :size="22" />{{ main.label }}</RouterLink>
    </div>
    <div v-else class="actions">
      <RouterLink v-if="views.length > 1" :to="practiceLink({ section: 'toutes' })" class="btn outline" @click="enterImmersive">Jouer le morceau en entier</RouterLink>
      <RouterLink v-else :to="practiceLink({ mode: 'decouper' })" class="btn outline" @click="enterImmersive"><AppIcon name="cut" />Découper en sections</RouterLink>
      <RouterLink :to="practiceLink()" class="btn solid" @click="enterImmersive"><AppIcon name="play" :size="22" />{{ main?.label }}</RouterLink>
    </div>

    <dialog ref="statusDialog" aria-labelledby="status-title">
      <h2 id="status-title">Où en es-tu ?</h2>
      <p>{{ rated?.label }}</p>
      <div class="choices" role="group" aria-labelledby="status-title">
        <button
          v-for="status in STATUSES" :key="status" type="button" class="btn state" :aria-pressed="rated?.status === status"
          @click="rate([rated!.id], status)"
        >
          <span class="swatch" :class="`status-${status}`" />{{ STATUS_LABELS[status] }}
          <AppIcon v-if="rated?.status === status" class="push" name="check" />
        </button>
        <button v-if="views.length > 1" type="button" class="btn outline all" @click="rate(views.map((s) => s.id), 'mastered')">
          Tout le morceau est maîtrisé
        </button>
        <button type="button" class="btn outline" @click="statusDialog?.close()">Annuler</button>
      </div>
    </dialog>

    <dialog ref="noteDialog" aria-labelledby="note-title">
      <form @submit.prevent="saveNote">
        <h2 id="note-title" class="heading" tabindex="-1" autofocus>Note</h2>
        <textarea
          ref="noteField" v-model="newNote" class="field" rows="7" :maxlength="NOTE_MAX_LENGTH"
          aria-labelledby="note-title" placeholder="Doigté, passage à surveiller…"
        />
        <div class="choices">
          <button type="submit" class="btn solid">Enregistrer</button>
          <button type="button" class="btn outline" @click="noteDialog?.close()">Annuler</button>
        </div>
      </form>
    </dialog>

    <dialog ref="sectionDialog" aria-labelledby="section-title" @cancel="onSectionCancel">
      <template v-if="isRemoving">
        <h2 id="section-title">Supprimer la section {{ edited?.letter }} ?</h2>
        <p v-if="edited && absorber" class="effect">
          Son passage, de {{ formatTime(edited.startSec) }} à {{ formatTime(edited.endSec) }}, rejoindra la section {{ absorber.letter }}{{
            absorber.status !== edited.status && absorber.status !== 'learning' ? ', qui passera «\u00a0en cours\u00a0»' : '' }}.
        </p>
        <div class="choices">
          <button type="button" class="btn solid" @click="remove">Supprimer</button>
          <button ref="keepButton" type="button" class="btn outline" @click="isRemoving = false">Garder</button>
        </div>
      </template>
      <form v-else @submit.prevent="saveName">
        <!-- Le titre prend le focus : sur le champ, le clavier s'ouvrirait et cacherait « Supprimer ». -->
        <h2 id="section-title" class="heading" tabindex="-1" autofocus>Modifier la section {{ edited?.letter }}</h2>
        <input
          v-model="newName" class="field" maxlength="30" autocomplete="off" enterkeyhint="done"
          :aria-label="`Nom de la section ${edited?.letter}`" placeholder="Refrain, pont…"
        />
        <div class="choices">
          <button type="submit" class="btn solid">Enregistrer</button>
          <button type="button" class="btn outline" @click="sectionDialog?.close()">Annuler</button>
          <button v-if="views.length > 1" type="button" class="btn bare" @click="askRemoval"><AppIcon name="trash" :size="22" />Supprimer la section</button>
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
h1.m { font-size: clamp(30px, 9.5vw, 42px); line-height: 1.05; }
h1.s { font-size: clamp(26px, 7.5vw, 34px); line-height: 1.1; }
p { font-size: 17px; line-height: 24px; }
.note { display: flex; align-items: flex-start; gap: 12px; min-height: 48px; margin-top: 4px; padding: 8px 0; font-size: 17px; line-height: 24px; text-align: left; }
/* Trois lignes au plus : les sections restent à l'écran. La note entière se lit en la touchant. */
.excerpt {
  flex: 1; min-width: 0; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; line-clamp: 3;
  overflow: hidden; overflow-wrap: anywhere; white-space: pre-line;
}
.add-note { align-self: flex-start; margin-left: -12px; }
ul { display: flex; flex-direction: column; gap: 4px; margin: 24px 0; }
.line { display: flex; }
.edit { display: grid; place-items: center; width: 48px; min-height: 48px; margin-right: -12px; flex: none; }
.row { flex: 1; min-width: 0; display: flex; align-items: center; gap: 16px; padding-left: 16px; font-size: 16px; }
.mark { display: grid; place-items: center; width: 60px; flex: none; border-radius: 4px; font-size: 24px; font-weight: 750; }
.text { flex: 1; min-width: 0; font-size: 15px; line-height: 20px; }
.text strong { display: block; font-size: 21px; line-height: 26px; font-weight: 650; overflow-wrap: anywhere; }
.tip { margin-bottom: 16px; }
.actions {
  position: sticky; bottom: 0; display: grid; gap: 8px; margin: auto -20px 0;
  padding: 12px 20px calc(20px + env(safe-area-inset-bottom)); background: var(--piece);
}
.heading { outline: none; }
.effect { margin-top: 8px; }
.field { display: block; width: 100%; height: 54px; margin-top: 16px; padding: 0 14px; border: 2px solid var(--ink); border-radius: 10px; background: #fff; font-size: 17px; font-weight: 500; }
textarea.field { height: auto; padding-block: 12px; line-height: 24px; resize: none; }
.field::placeholder { color: var(--day-muted); opacity: 1; }
.choices { display: grid; gap: 8px; margin-top: 16px; }
.state { justify-content: flex-start; gap: 12px; }
.swatch { width: 28px; height: 28px; flex: none; border-radius: 4px; }
.all { margin-top: 8px; }
</style>
