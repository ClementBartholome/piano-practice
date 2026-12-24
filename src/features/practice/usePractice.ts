import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch, type Ref } from 'vue'
import { restoreCut, type CutStep } from '../../domain/cutHistory'
import { LoopController } from '../../domain/loopController'
import type { Piece, Section, SectionStatus } from '../../domain/piece'
import { progressiveRate } from '../../domain/playbackRate'
import type { PlayerCommand } from '../../domain/playerCommand'
import { PracticeClock } from '../../domain/practiceClock'
import type { PracticeSession } from '../../domain/practiceSession'
import { withStatuses } from '../../domain/repertoire'
import { SectionCoverage } from '../../domain/sectionCoverage'
import { addTurn, loopedSections, rangeOf, slowestRate } from '../../domain/sectionLoop'
import {
  absorberOf,
  canCutAt,
  cutAt,
  describeSections,
  moveStart,
  patchSection,
  removeSection,
  sectionAt,
} from '../../domain/sections'
import type { PlaybackState, VideoPlayer } from '../../domain/videoPlayer'
import { createId } from '../../infrastructure/createId'
import { pieces, sessions } from '../../infrastructure/storage'
import { createYouTubePlayer } from '../../infrastructure/youTubePlayer'

const TICK_MS = 50
const SAVE_EVERY_MS = 5_000
const SKIP_SEC = 5
/** En dessous, on considère que le lecteur a juste été ouvert. */
const MIN_SESSION_SEC = 5
/** On boucle juste avant la toute fin, pour éviter l'écran de suggestions de YouTube. */
const END_MARGIN_SEC = 0.4

export type PracticeMode = 'play' | 'speed' | 'cut' | 'summary'

export interface PracticeOptions {
  mode: PracticeMode
  /** `null` : jouer le morceau en entier, sans boucle. */
  sectionId: string | null
}

export function usePractice(initial: Piece, options: PracticeOptions, container: Ref<HTMLElement | null>) {
  // Objets toujours remplacés, jamais modifiés : IndexedDB refuse les proxys de Vue.
  const piece = shallowRef(initial)
  const player = shallowRef<VideoPlayer | null>(null)
  let loop: LoopController | null = null
  let timer: ReturnType<typeof setInterval> | undefined
  let unmounted = false
  /** Avant la première lecture, YouTube démarrerait tout seul au moindre saut. */
  let started = false

  const mode = ref<PracticeMode>(options.mode)
  const state = ref<PlaybackState>('idle')
  const error = ref('')
  const currentSec = ref(0)
  const rates = ref<number[]>([0.5, 0.75, 1, 1.25])
  const activeId = ref(options.sectionId)
  /** Tours enchaînés depuis le choix de la section : c'est eux qui font monter la vitesse. */
  const streak = ref(0)
  const wholeRate = ref(1)
  /** Nombre de sections enchaînées à partir de la section active. Le temps de la séance seulement. */
  const loopCount = ref(1)
  /** Vitesse réglée pour l'enchaînement en cours. `null` : celle de sa section la plus lente. */
  const chainRate = ref<number | null>(null)

  const clock = new PracticeClock()
  const session: PracticeSession = {
    id: createId(),
    pieceId: initial.id,
    startedAt: Date.now(),
    activeSec: 0,
    turns: {},
  }
  const sessionSec = ref(0)
  const sessionTurns = shallowRef<Record<string, number>>({})
  let lastSavedAt = 0
  const coverage = new SectionCoverage()
  /** Sections jouées en déroulant le morceau, sans boucle. */
  const playedIds = shallowRef<string[]>([])

  const durationSec = computed(() => piece.value.durationSec)
  const sections = computed(() => describeSections(piece.value.sections, durationSec.value))
  const active = computed(() => sections.value.find((s) => s.id === activeId.value) ?? null)
  const looped = computed(() => loopedSections(sections.value, activeId.value, loopCount.value))
  const isChained = computed(() => looped.value.length > 1)
  /** Section qui suit la boucle, donc celle qu'on peut y ajouter. */
  const nextToLoop = computed(() => {
    const last = looped.value.at(-1)
    return (last && sections.value[last.index + 1]) ?? null
  })
  const isPlaying = computed(() => state.value === 'playing' || state.value === 'buffering')
  const isReady = computed(() => player.value !== null)
  const canCut = computed(() => canCutAt(piece.value.sections, durationSec.value, currentSec.value))
  const rate = computed(() => {
    const section = active.value
    if (!section) return wholeRate.value
    if (isChained.value) return chainRate.value ?? slowestRate(looped.value)
    return section.progressive
      ? progressiveRate(section.rate, streak.value, rates.value)
      : section.rate
  })

  /** La reprise se fait à la dernière section réellement jouée, d'où qu'on l'ait choisie. */
  watch(
    () => (state.value === 'playing' && mode.value === 'play' ? activeId.value : null),
    (id) => {
      if (id && id !== piece.value.lastSectionId) update({ lastSectionId: id })
    },
  )

  onMounted(async () => {
    currentSec.value = entryOf(active.value)
    try {
      const created = await createYouTubePlayer(
        container.value!,
        initial.videoId,
        { onStateChange, onError: (message) => (error.value = message) },
        { startSec: currentSec.value },
      )
      if (unmounted) return created.destroy()
      loop = new LoopController(created, onTurn)
      const available = created.getAvailableRates()
      if (available.length > 0) rates.value = available
      player.value = created
      sync()
      timer = setInterval(tick, TICK_MS)
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Le lecteur ne démarre pas. Recharge la page.'
    }
  })
  onMounted(() => {
    document.addEventListener('visibilitychange', saveSession)
    window.addEventListener('pagehide', saveSession)
  })
  onBeforeUnmount(() => {
    unmounted = true
    clearInterval(timer)
    document.removeEventListener('visibilitychange', saveSession)
    window.removeEventListener('pagehide', saveSession)
    void saveSession()
    player.value?.destroy()
  })

  // --- Suivi du lecteur

  function tick() {
    const p = player.value
    if (!p || !loop) return
    learnDuration(p.getDuration())
    if (started) currentSec.value = p.getCurrentTime()
    if (state.value === 'playing') loop.tick(currentSec.value)
    if (state.value === 'playing' && mode.value === 'play' && !activeId.value) {
      coverage.tick(sections.value, currentSec.value)
    } else coverage.interrupt()

    const now = performance.now()
    clock.tick(now, isPlaying.value)
    sessionSec.value = clock.activeSec
    if (now - lastSavedAt > SAVE_EVERY_MS) {
      lastSavedAt = now
      void saveSession()
    }
  }

  function onStateChange(next: PlaybackState) {
    state.value = next
    if (next === 'playing') {
      started = true
      error.value = ''
    }
    if (next === 'ended' && loop?.range) {
      loop.completeTurn()
      player.value?.play()
    }
  }

  function onTurn() {
    if (looped.value.length === 0) return
    streak.value++
    session.turns = addTurn(session.turns, looped.value)
    sessionTurns.value = session.turns
    const untouched = looped.value.filter((s) => s.status === 'todo')
    if (untouched.length > 0) setStatuses(Object.fromEntries(untouched.map((s) => [s.id, 'learning'])))
    sync()
  }

  function learnDuration(seconds: number) {
    if (seconds > 0 && Math.abs(seconds - piece.value.durationSec) >= 0.5) {
      update({ durationSec: seconds })
    }
  }

  /** Reporte la boucle, l'élan et la vitesse choisis sur le lecteur. */
  function sync() {
    if (!loop) return
    loop.leadInSec = piece.value.leadInSec
    loop.range = mode.value === 'cut' ? null : rangeOf(looped.value, durationSec.value - END_MARGIN_SEC)
    player.value?.setRate(mode.value === 'cut' ? 1 : rate.value)
  }

  function entryOf(section: { startSec: number } | null): number {
    return section ? Math.max(0, section.startSec - piece.value.leadInSec) : 0
  }

  // --- Enregistrement

  function update(patch: Partial<Piece>) {
    piece.value = { ...piece.value, ...patch }
    void pieces.save(piece.value)
    sync()
  }

  const setSections = (next: Section[]) => update({ sections: next })

  async function saveSession() {
    if (clock.activeSec < MIN_SESSION_SEC || clock.activeSec === session.activeSec) return
    const isFirst = session.activeSec === 0
    session.activeSec = clock.activeSec
    if (isFirst) update({ lastPracticedAt: Date.now() })
    await sessions.save({ ...session })
  }

  // --- Lecture

  function play() {
    // Un saut avant la première lecture suffit à lancer la vidéo au bon endroit.
    if (!started) player.value?.seekTo(currentSec.value)
    player.value?.play()
  }

  function replay() {
    if (loop?.range) loop.replay()
    else player.value?.seekTo(0)
    player.value?.play()
  }

  function skip(deltaSec: number) {
    if (loop?.range) return loop.skip(currentSec.value, deltaSec)
    seek(currentSec.value + deltaSec)
  }

  function seek(seconds: number) {
    const target = Math.min(durationSec.value - END_MARGIN_SEC, Math.max(0, seconds))
    currentSec.value = target
    if (started) player.value?.seekTo(target)
  }

  /** Choisit une section et la lance, seule. Choisir celle qui tourne déjà seule quitte la boucle. */
  function select(id: string) {
    const quits = activeId.value === id && !isChained.value
    unchain()
    activeId.value = quits ? null : id
    streak.value = 0
    sync()
    if (!activeId.value) return
    replay()
  }

  function extendLoop() {
    // La découpe porte sur une seule section, et n'a pas de boucle.
    if (mode.value === 'cut' || !nextToLoop.value) return
    loopCount.value = looped.value.length + 1
    streak.value = 0
    sync()
    replay()
  }

  /** Ne garde que la première section de l'enchaînement, avec sa propre vitesse. */
  function unchain() {
    if (loopCount.value === 1) return
    loopCount.value = 1
    chainRate.value = null
    streak.value = 0
  }

  function selectNeighbour(offset: 1 | -1) {
    const from = active.value?.index ?? sectionAt(sections.value, currentSec.value)?.index ?? 0
    const next = sections.value[from + offset]
    if (!next) return
    // Dans la découpe, rien ne tourne en boucle : on va à la section, comme en la touchant dans la frise.
    if (mode.value === 'cut') editAt(next.id, next.startSec)
    else select(next.id)
  }

  const handlers: Record<PlayerCommand, () => void> = {
    togglePlay: () => (isPlaying.value ? player.value?.pause() : play()),
    rewind: () => skip(-SKIP_SEC),
    forward: () => skip(SKIP_SEC),
    replaySection: replay,
    nextSection: () => selectNeighbour(1),
    previousSection: () => selectNeighbour(-1),
    extendLoop,
  }

  function dispatch(command: PlayerCommand) {
    if (player.value && mode.value !== 'summary') handlers[command]()
  }

  function setMode(next: PracticeMode) {
    const previous = mode.value
    mode.value = next
    if (next === 'cut') unchain()
    sync()
    if (previous === 'cut') cutSteps.value = []
    if (next === 'summary') {
      player.value?.pause()
      playedIds.value = coverage.playedIds(sections.value)
    }
    // En sortant de la découpe, on revient dans la section choisie.
    if (previous === 'cut' && next === 'play' && active.value) {
      if (isPlaying.value) replay()
      else seek(entryOf(active.value))
    }
  }

  // --- Vitesse

  function setSpeed(patch: { rate?: number; progressive?: boolean }) {
    streak.value = 0
    if (isChained.value) chainRate.value = patch.rate ?? chainRate.value
    else if (active.value) setSections(patchSection(piece.value.sections, active.value.id, patch))
    else if (patch.rate) wholeRate.value = patch.rate
    sync()
  }

  // --- Découpe

  /** Le temps de la découpe seulement : chaque étape garde l'état d'avant la modification. */
  const cutSteps = shallowRef<readonly CutStep[]>([])
  const canUndo = computed(() => cutSteps.value.length > 0)

  function changeCut(patch: Partial<Pick<Piece, 'sections' | 'lastSectionId'>>, nextActiveId: string | null) {
    const { sections, lastSectionId } = piece.value
    cutSteps.value = [...cutSteps.value, { sections, lastSectionId, activeId: activeId.value }]
    activeId.value = nextActiveId
    update(patch)
  }

  function undo() {
    const step = cutSteps.value.at(-1)
    if (!step) return
    cutSteps.value = cutSteps.value.slice(0, -1)
    activeId.value = step.activeId
    update({ sections: restoreCut(step, piece.value.sections), lastSectionId: step.lastSectionId })
  }

  /** Dans la découpe, toucher la frise choisit la section et déplace la lecture. */
  function editAt(id: string, seconds: number) {
    activeId.value = id
    seek(seconds)
  }

  function cut() {
    if (!canCut.value) return
    const id = createId()
    changeCut({ sections: cutAt(piece.value.sections, currentSec.value, id) }, id)
  }

  function removeActive() {
    const id = activeId.value
    const absorber = id && absorberOf(piece.value.sections, id)
    if (absorber) changeCut(removeSection(piece.value, id), absorber.id)
  }

  /** Déplace une limite, puis fait entendre l'endroit concerné. */
  function nudge(bound: 'start' | 'end', deltaSec: number) {
    const section = active.value
    if (!section) return
    const moved = bound === 'start' ? section : sections.value[section.index + 1]
    if (!moved) return
    const next = moveStart(piece.value.sections, moved.id, deltaSec, durationSec.value)
    const limit = next.find((s) => s.id === moved.id)!.startSec
    // Une limite déjà en butée ne laisse rien à annuler.
    if (limit !== moved.startSec) changeCut({ sections: next }, section.id)
    seek(bound === 'start' ? limit : limit - 2)
  }

  function rename(name: string) {
    if (active.value) {
      setSections(patchSection(piece.value.sections, active.value.id, { name: name.trim() }))
    }
  }

  function setLeadIn(seconds: number) {
    update({ leadInSec: seconds })
  }

  function setStatuses(statuses: Record<string, SectionStatus>) {
    update(withStatuses(piece.value, statuses, Date.now()))
  }

  return {
    active, canCut, canUndo, currentSec, durationSec, error, isChained, isPlaying, isReady, looped, mode, nextToLoop, piece,
    playedIds, rate, rates, sections, sessionSec, sessionTurns, wholeRate,
    cut, dispatch, editAt, nudge, removeActive, rename, saveSession, select, setLeadIn, setMode,
    setSpeed, setStatuses, undo,
  }
}
