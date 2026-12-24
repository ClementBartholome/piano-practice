<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { formatTime } from '../../domain/format'
import { newSection, PIECE_COLORS, type Piece, type PieceColor } from '../../domain/piece'
import type { VideoPlayer } from '../../domain/videoPlayer'
import { replaceSuggestion, suggestTitle } from '../../domain/videoTitle'
import { parseYouTubeId } from '../../domain/youtubeUrl'
import { createId } from '../../infrastructure/createId'
import { pieces } from '../../infrastructure/storage'
import { createYouTubePlayer } from '../../infrastructure/youTubePlayer'
import AppIcon from '../../ui/AppIcon.vue'
import { enterImmersive } from '../practice/immersive'

const props = defineProps<{ id?: string }>()
const route = useRoute()
const router = useRouter()

const existing = shallowRef<Piece | null>(null)
const library = shallowRef<Piece[]>([])
const ready = ref(false)
const url = ref('')
const title = ref('')
const source = ref('')
const color = ref<PieceColor>('bleu')
const error = ref('')
const video = ref({ channel: '', durationSec: 0 })
const isLoading = ref(false)
const container = ref<HTMLElement | null>(null)
const confirmation = ref<HTMLDialogElement | null>(null)

const videoId = computed(() => parseYouTubeId(url.value))
const duplicate = computed(() => library.value.find((p) => p.videoId === videoId.value))
const backLink = computed(() => (props.id ? { name: 'piece', params: { id: props.id } } : { name: 'library' }))
const canSave = computed(() =>
  existing.value !== null || (videoId.value !== null && video.value.durationSec > 0),
)

onMounted(async () => {
  if (props.id) {
    const piece = await pieces.get(props.id)
    if (!piece) return router.replace({ name: 'library' })
    existing.value = piece
    title.value = piece.title
    source.value = piece.source
    color.value = piece.color
  } else {
    // La couleur la moins utilisée, pour distinguer les morceaux d'un coup d'œil.
    library.value = await pieces.list()
    const used = library.value.map((p) => p.color)
    const count = (c: PieceColor) => used.filter((u) => u === c).length
    color.value = [...PIECE_COLORS].sort((a, b) => count(a) - count(b))[0]!
    // Lien reçu par « Partager » depuis YouTube.
    if (typeof route.query.lien === 'string') url.value = route.query.lien
  }
  ready.value = true
})

// --- Aperçu : le vrai lecteur confirme que la vidéo est jouable et donne titre et durée.
let player: VideoPlayer | null = null
let request = 0
let suggested = { title: '', source: '' }

watch(videoId, async (id) => {
  const current = ++request
  player?.destroy()
  player = null
  error.value = ''
  video.value = { channel: '', durationSec: 0 }
  isLoading.value = id !== null
  if (!id || !container.value) return
  try {
    const created = await createYouTubePlayer(
      container.value, id,
      { onStateChange: () => {}, onError: (message) => { if (current === request) error.value = message } },
      { controls: true },
    )
    if (current !== request) return created.destroy()
    player = created
    video.value = { channel: created.getChannel(), durationSec: created.getDuration() }
    const suggestion = suggestTitle(created.getTitle())
    title.value = replaceSuggestion(title.value, suggested.title, suggestion.title)
    source.value = replaceSuggestion(source.value, suggested.source, suggestion.source)
    suggested = suggestion
    if (!video.value.durationSec) error.value = 'Cette vidéo est introuvable, privée ou en direct. Essaies-en une autre.'
  } catch (e) {
    if (current === request) error.value = e instanceof Error ? e.message : "L'aperçu ne se charge pas."
  } finally {
    if (current === request) isLoading.value = false
  }
})
onBeforeUnmount(() => {
  request++
  player?.destroy()
})

async function save() {
  if (!canSave.value) {
    if (!videoId.value) error.value = "Ce lien ne correspond pas à une vidéo YouTube. Colle l'adresse complète de la vidéo."
    return
  }
  const details = { title: title.value.trim() || 'Sans titre', source: source.value.trim(), color: color.value }
  if (existing.value) {
    await pieces.save({ ...existing.value, ...details })
    return router.replace(backLink.value)
  }
  void enterImmersive()
  const now = Date.now()
  const piece: Piece = {
    ...details,
    ...video.value,
    id: createId(),
    videoId: videoId.value!,
    sections: [newSection(createId(), 0)],
    leadInSec: 2,
    lastSectionId: null,
    createdAt: now,
    updatedAt: now,
    lastPracticedAt: null,
  }
  await pieces.save(piece)
  // Le retour arrière mène à la fiche, pas au formulaire déjà envoyé.
  await router.replace({ name: 'piece', params: { id: piece.id } })
  await router.push({ name: 'practice', params: { id: piece.id }, query: { mode: 'decouper' } })
}

async function remove() {
  confirmation.value?.close()
  await pieces.remove(props.id!)
  await router.replace({ name: 'library' })
}
</script>

<template>
  <main v-show="ready" class="form" :data-color="color">
    <nav>
      <RouterLink :to="backLink" replace class="btn bare" aria-label="Retour"><AppIcon name="back" :size="26" /></RouterLink>
    </nav>
    <h1 class="title">{{ id ? 'Modifier le morceau' : 'Ajouter un morceau' }}</h1>
    <form novalidate @submit.prevent="save">
      <template v-if="!id">
        <label for="url">Lien YouTube</label>
        <input id="url" v-model="url" type="url" inputmode="url" autocomplete="off" placeholder="https://youtu.be/…" :aria-describedby="error ? 'error' : undefined" />
        <p v-if="error" id="error" class="error" role="alert">{{ error }}</p>
        <p v-if="duplicate" class="known" role="status">
          Tu as déjà cette vidéo : <RouterLink :to="{ name: 'piece', params: { id: duplicate.id } }" replace>ouvrir {{ duplicate.title }}</RouterLink>
        </p>
        <div v-show="videoId" class="preview"><div ref="container" /></div>
        <p v-if="videoId && !error" class="info" aria-live="polite">
          {{ isLoading ? 'Chargement de la vidéo…' : `${video.channel}, ${formatTime(video.durationSec)}` }}
        </p>
      </template>
      <label for="title">Titre</label>
      <input id="title" v-model="title" autocomplete="off" maxlength="80" />
      <label for="source">Œuvre ou compositeur</label>
      <input id="source" v-model="source" autocomplete="off" maxlength="80" />
      <fieldset>
        <legend>Couleur</legend>
        <label v-for="c in PIECE_COLORS" :key="c" class="swatch" :data-color="c">
          <input v-model="color" type="radio" name="color" :value="c" class="sr-only" />
          <span class="sr-only">{{ c }}</span>
          <AppIcon v-if="c === color" name="check" />
        </label>
      </fieldset>
      <div class="actions">
        <button v-if="id" type="button" class="btn outline" @click="confirmation?.showModal()">Supprimer le morceau</button>
        <button type="submit" class="btn solid" :disabled="isLoading">{{ id ? 'Enregistrer' : 'Ajouter et découper' }}</button>
      </div>
    </form>

    <dialog ref="confirmation" aria-labelledby="confirm-title">
      <h2 id="confirm-title">Supprimer « {{ existing?.title }} » ?</h2>
      <p>Ses sections et son temps de pratique seront effacés définitivement.</p>
      <div class="actions">
        <button type="button" class="btn solid" @click="remove">Supprimer</button>
        <button type="button" class="btn outline" autofocus @click="confirmation?.close()">Garder</button>
      </div>
    </dialog>
  </main>
</template>

<style scoped>
.form {
  display: flex; flex-direction: column; max-width: 520px; min-height: 100dvh; margin: 0 auto;
  padding: calc(12px + env(safe-area-inset-top)) 20px calc(20px + env(safe-area-inset-bottom)); background: var(--piece);
}
nav { display: flex; margin-left: -12px; }
h1 { margin-top: 8px; font-size: clamp(38px, 12.8vw, 56px); line-height: 1; }
form { flex: 1; display: flex; flex-direction: column; }
form > label { margin-top: 18px; }
form > label, legend { margin-bottom: 6px; padding: 0; font-size: 16px; line-height: 21px; font-weight: 600; }
form > input { width: 100%; height: 54px; padding: 0 14px; border: 2px solid var(--ink); border-radius: 10px; background: #fff; color: var(--ink); font-size: 17px; font-weight: 500; }
input::placeholder { color: var(--day-muted); opacity: 1; }
.preview { margin-top: 12px; aspect-ratio: 16 / 9; overflow: hidden; border-radius: 4px; background: #10131c; }
.preview > div, .preview :deep(iframe) { display: block; width: 100%; height: 100%; border: 0; }
.known { margin-top: 8px; font-size: 16px; line-height: 22px; }
.known a { display: inline-block; padding: 11px 0; font-weight: 650; text-decoration: underline; }
.info { margin-top: 8px; font-size: 15px; line-height: 20px; }
.error { margin-top: 8px; padding: 10px 12px; border-radius: 6px; background: var(--ink); color: #fff; font-size: 16px; line-height: 22px; }
fieldset { display: flex; justify-content: space-between; gap: 10px; min-width: 0; margin: 18px 0 0; padding: 0; border: 0; }
.swatch { flex: 1; display: grid; place-items: center; position: relative; height: 48px; border: 2px solid var(--ink); border-radius: 4px; background: var(--piece); cursor: pointer; }
.swatch:has(:focus-visible) { outline: 3px solid var(--ink); outline-offset: 2px; }
.actions { display: grid; gap: 8px; margin-top: auto; padding-top: 24px; }
.btn:disabled { opacity: 0.55; }
dialog p { margin-top: 8px; font-size: 17px; line-height: 24px; }
</style>
