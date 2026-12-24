<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import { useRouter } from 'vue-router'
import { capitalize, formatAgo, formatDuration, formatMonth, formatTime, plural } from '../../domain/format'
import { cleanNote, NOTE_MAX_LENGTH, STATUS_LABELS, type Piece, type SectionStatus } from '../../domain/piece'
import { totalSec, totalTurns, type PracticeSession } from '../../domain/practiceSession'
import { becomesLearned, mainAction, resumeLabel, withStatuses } from '../../domain/repertoire'
import { absorberOf, describeSections, patchSection, removeSection, type SectionView } from '../../domain/sections'
import { pieces, sessions } from '../../infrastructure/storage'
import AppIcon from '../../ui/AppIcon.vue'
import { takeCheer } from '../../ui/cheer'
import ResumeMarker from '../../ui/ResumeMarker.vue'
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
  if (takeCheer(props.id)) cheer()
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

/** Revient en arrière quand c'est possible, pour retrouver le rayon, la recherche et le défilement. */
function backToLibrary() {
  if (/^\/(\?|$)/.test(window.history.state?.back ?? '')) router.back()
  else void router.push({ name: 'library' })
}

const CHEER_MS = 1600
const isCheering = ref(false)
let cheerTimer: ReturnType<typeof setTimeout> | undefined

function cheer() {
  isCheering.value = true
  cheerTimer = setTimeout(() => (isCheering.value = false), CHEER_MS)
}
onBeforeUnmount(() => clearTimeout(cheerTimer))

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
  const before = piece.value
  const statuses = Object.fromEntries(sectionIds.map((id) => [id, status]))
  await save(withStatuses(before, statuses, Date.now()))
  statusDialog.value?.close()
  if (becomesLearned(before, piece.value)) cheer()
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
  <main v-if="piece" class="sheet night" :data-color="piece.color">
    <nav>
      <button type="button" aria-label="Retour aux morceaux" @click="backToLibrary"><AppIcon name="back" /></button>
      <RouterLink :to="{ name: 'edit', params: { id } }" class="push"><AppIcon name="edit" />Modifier</RouterLink>
      <RouterLink :to="practiceLink({ mode: 'decouper' })" @click="enterImmersive"><AppIcon name="cut" />Découper</RouterLink>
    </nav>
    <header class="pix-win piece">
      <h1 class="title" :class="titleSize(piece.title)">{{ piece.title }}</h1>
      <p>{{ [piece.source, piece.channel && `vidéo de ${piece.channel}`].filter(Boolean).join(', ') }}</p>
      <p>{{ practice }}</p>
      <p v-if="dates">{{ dates }}</p>
    </header>
    <button v-if="piece.note" type="button" class="pix-win paper note" @click="openNote">
      <span class="sr-only">Modifier la note : </span><span class="excerpt">{{ piece.note }}</span><AppIcon name="edit" />
    </button>
    <button v-else type="button" class="add-note" @click="openNote"><AppIcon name="plus" />Ajouter une note</button>

    <ul class="pix-win on-night" :class="{ marked: main?.resumedId }">
      <li v-for="s in views" :key="s.id" class="line">
        <ResumeMarker v-if="s.id === main?.resumedId" />
        <button
          type="button" class="mark" :class="`status-${s.status}`"
          :aria-label="`Noter l'avancement, ${s.label} : ${STATUS_LABELS[s.status].toLowerCase()}`" @click="openStatus(s)"
        ><span class="letter">{{ s.letter }}</span></button>
        <RouterLink :to="practiceLink({ section: s.id })" class="row" @click="enterImmersive">
          <span class="text"><strong class="title">{{ s.name || (views.length > 1 ? `Section ${s.letter}` : 'Morceau entier') }}</strong><span>{{ progress(s) }}</span></span>
          <span class="time">{{ formatTime(s.startSec) }}</span>
        </RouterLink>
        <button v-if="views.length > 1 || s.name" type="button" class="edit" :aria-label="`Modifier la section ${s.letter}`" @click="openSection(s)">
          <AppIcon name="edit" />
        </button>
      </li>
    </ul>
    <p v-if="views.length === 1" class="tip">Découpe la vidéo en sections pour les travailler une par une.</p>

    <div v-if="main?.wholePiece" class="actions">
      <p>Rejoue-le en entier, puis note ce qui tient encore.</p>
      <RouterLink :to="practiceLink()" class="pix-btn quiet btn" @click="enterImmersive">{{ resumeLabel(piece) }}</RouterLink>
      <RouterLink :to="practiceLink({ section: 'toutes' })" class="pix-btn piece btn" @click="enterImmersive"><AppIcon name="play" />{{ main.label }}</RouterLink>
    </div>
    <div v-else class="actions">
      <RouterLink v-if="views.length > 1" :to="practiceLink({ section: 'toutes' })" class="pix-btn quiet btn" @click="enterImmersive">Jouer le morceau en entier</RouterLink>
      <RouterLink v-else :to="practiceLink({ mode: 'decouper' })" class="pix-btn quiet btn" @click="enterImmersive"><AppIcon name="cut" />Découper en sections</RouterLink>
      <RouterLink :to="practiceLink()" class="pix-btn piece btn" @click="enterImmersive"><AppIcon name="play" />{{ main?.label }}</RouterLink>
    </div>

    <div v-if="isCheering" class="cheer" aria-hidden="true">
      <AppIcon v-for="n in 5" :key="n" name="note" :size="n % 2 ? 36 : 24" />
    </div>

    <dialog ref="statusDialog" class="pix-win paper" aria-labelledby="status-title">
      <h2 id="status-title" class="title">Où en es-tu ?</h2>
      <p>{{ rated?.label }}</p>
      <div class="choices" role="group" aria-labelledby="status-title">
        <button
          v-for="status in STATUSES" :key="status" type="button" class="pix-btn btn state" :aria-pressed="rated?.status === status"
          @click="rate([rated!.id], status)"
        >
          <span class="swatch" :class="`status-${status}`" />{{ STATUS_LABELS[status] }}
          <AppIcon v-if="rated?.status === status" class="push" name="check" />
        </button>
        <button v-if="views.length > 1" type="button" class="pix-btn btn small" @click="rate(views.map((s) => s.id), 'mastered')">
          Tout le morceau est maîtrisé
        </button>
        <button type="button" class="pix-btn btn" @click="statusDialog?.close()">Annuler</button>
      </div>
    </dialog>

    <dialog ref="noteDialog" class="pix-win paper" aria-labelledby="note-title">
      <form @submit.prevent="saveNote">
        <h2 id="note-title" class="title" tabindex="-1" autofocus>Note</h2>
        <textarea
          ref="noteField" v-model="newNote" class="pix field" rows="7" :maxlength="NOTE_MAX_LENGTH"
          aria-labelledby="note-title" placeholder="Doigté, passage à surveiller…"
        />
        <div class="choices">
          <button type="submit" class="pix-btn ink btn">Enregistrer</button>
          <button type="button" class="pix-btn btn" @click="noteDialog?.close()">Annuler</button>
        </div>
      </form>
    </dialog>

    <dialog ref="sectionDialog" class="pix-win paper" aria-labelledby="section-title" @cancel="onSectionCancel">
      <template v-if="isRemoving">
        <h2 id="section-title" class="title">Supprimer la section {{ edited?.letter }} ?</h2>
        <p v-if="edited && absorber" class="effect">
          Son passage, de {{ formatTime(edited.startSec) }} à {{ formatTime(edited.endSec) }}, rejoindra la section {{ absorber.letter }}{{
            absorber.status !== edited.status && absorber.status !== 'learning' ? ', qui passera «\u00a0en cours\u00a0»' : '' }}.
        </p>
        <div class="choices">
          <button type="button" class="pix-btn ink btn" @click="remove">Supprimer</button>
          <button ref="keepButton" type="button" class="pix-btn btn" @click="isRemoving = false">Garder</button>
        </div>
      </template>
      <form v-else @submit.prevent="saveName">
        <!-- Le titre prend le focus : sur le champ, le clavier s'ouvrirait et cacherait « Supprimer ». -->
        <h2 id="section-title" class="title" tabindex="-1" autofocus>Modifier la section {{ edited?.letter }}</h2>
        <input
          v-model="newName" class="pix field" maxlength="30" autocomplete="off" enterkeyhint="done"
          :aria-label="`Nom de la section ${edited?.letter}`" placeholder="Refrain, pont…"
        />
        <div class="choices">
          <button type="submit" class="pix-btn ink btn">Enregistrer</button>
          <button type="button" class="pix-btn btn" @click="sectionDialog?.close()">Annuler</button>
          <button v-if="views.length > 1" type="button" class="btn small" @click="askRemoval"><AppIcon name="trash" />Supprimer la section</button>
        </div>
      </form>
    </dialog>
  </main>
</template>

<style scoped>
.sheet { display: flex; flex-direction: column; gap: var(--s2); padding-top: env(safe-area-inset-top); }
nav { display: flex; padding-top: 4px; }
nav > * { display: flex; align-items: center; justify-content: center; gap: 6px; min-width: 48px; height: 48px; padding: 0 8px; font: 400 27px/27px var(--font-pixel); }
.push { margin-left: auto; }
@media (max-width: 350px) { nav > *, .marked strong { font-size: 22px; } }
header p { color: var(--mist); font-size: 16px; line-height: 22px; overflow-wrap: anywhere; }
h1 { margin-bottom: var(--s2); }
.note { display: flex; align-items: flex-start; gap: var(--s2); font-size: 16px; line-height: 22px; text-align: left; }
/* Trois lignes au plus : les sections restent à l'écran. La note entière se lit en la touchant. */
.excerpt {
  flex: 1; min-width: 0; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; line-clamp: 3;
  overflow: hidden; overflow-wrap: anywhere; white-space: pre-line;
}
.add-note { align-self: flex-start; display: flex; align-items: center; gap: var(--s2); min-height: 48px; padding: 0 var(--inset); font-size: 16px; font-weight: 600; }

/* 16 px : la liste des sections est un autre groupe que l'en-tête et la note. */
ul { margin-top: var(--s2); padding: calc(var(--u) * 2 + var(--s1)) calc(var(--u) * 5 + var(--s1)); }
.line { display: flex; align-items: center; min-height: 60px; }
.line + .line { border-top: 2px solid var(--night-line); }
/* Le personnage a sa colonne, pour que les lettres restent alignées. */
.marked .line { position: relative; padding-left: 40px; }
.marker { left: 2px; top: calc(50% - var(--u) * 12); }
.mark { display: grid; place-items: center; width: 48px; height: 48px; flex: none; }
.row { flex: 1; min-width: 0; min-height: 58px; display: flex; align-items: center; gap: var(--s2); padding: var(--s1) 0 var(--s1) var(--s2); }
.row:focus-visible, .edit:focus-visible { outline-offset: -3px; }
.text { flex: 1; min-width: 0; font-size: 14px; line-height: 18px; color: var(--mist); }
.text strong { display: block; color: var(--paper); }
.time { font: 400 22px/24px var(--font-pixel); }
.edit { display: grid; place-items: center; width: 48px; height: 48px; flex: none; color: var(--mist); }
.tip { padding: 0 var(--inset); font-size: 15px; line-height: 20px; color: var(--mist); }

.actions { position: sticky; bottom: 0; display: grid; gap: var(--s2); margin-top: auto; padding: var(--s2) 0 calc(var(--s1) + env(safe-area-inset-bottom)); background: var(--night); }
.actions p { font-size: 15px; line-height: 21px; text-align: center; color: var(--mist); }

.state { justify-content: flex-start; }
.swatch { width: 28px; height: 28px; flex: none; margin-right: var(--s1); }
/* Encre sur encre : choisie, « Maîtrisée » prend la couleur du morceau pour rester pleine. */
[aria-pressed='true'] .status-mastered { background: var(--piece); box-shadow: none; }
.small { font-size: 22px; line-height: 22px; }
textarea.field { height: auto; padding-block: 12px; line-height: 24px; resize: none; }

/* Des notes montent une fois : le morceau vient d'être entièrement maîtrisé. */
.cheer { position: fixed; inset: 0; z-index: 1; overflow: hidden; pointer-events: none; }
.cheer svg { position: absolute; bottom: 30%; color: var(--gold-text); filter: drop-shadow(var(--u) var(--u) 0 var(--night)); opacity: 0; animation: rise 1.2s steps(12, end) forwards; }
.cheer svg:nth-child(1) { left: 14%; }
.cheer svg:nth-child(2) { left: 32%; animation-delay: 0.15s; }
.cheer svg:nth-child(3) { left: 50%; animation-delay: 0.05s; }
.cheer svg:nth-child(4) { left: 68%; animation-delay: 0.25s; }
.cheer svg:nth-child(5) { left: 84%; animation-delay: 0.1s; }
@keyframes rise { 0% { transform: translateY(0); opacity: 1; } 80% { opacity: 1; } 100% { transform: translateY(-168px); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .cheer { display: none; } }
</style>
