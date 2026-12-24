import { computed, onBeforeUnmount, onMounted, ref, shallowRef, type Ref } from 'vue'
import { LoopController } from '../../domain/loopController'
import type { PlayerCommand } from '../../domain/playerCommand'
import {
  MIN_SECTION_SEC,
  nextSectionAfter,
  nudgeBound,
  sortSections,
  type Section,
} from '../../domain/section'
import type { PlaybackState, VideoPlayer } from '../../domain/videoPlayer'
import { createId } from '../../infrastructure/createId'
import { loadSections, saveSections } from '../../infrastructure/sectionStorage'
import { createYouTubePlayer } from '../../infrastructure/youTubePlayer'

const TICK_MS = 50
const REWIND_SEC = 5

export function usePractice(videoId: string, container: Ref<HTMLElement | null>) {
  const player = shallowRef<VideoPlayer | null>(null)
  let loop: LoopController | null = null
  let timer: ReturnType<typeof setInterval> | undefined
  let unmounted = false

  const state = ref<PlaybackState>('idle')
  const error = ref('')
  const notice = ref('')
  const title = ref('')
  const currentSec = ref(0)
  const durationSec = ref(0)
  const rate = ref(1)
  const rates = ref<number[]>([1])
  const loopEnabled = ref(true)
  const leadInSec = ref(2)
  const pendingStart = ref<number | null>(null)
  const sections = ref<Section[]>(loadSections(videoId))
  const activeId = ref<string | null>(null)

  const active = computed(() => sections.value.find((s) => s.id === activeId.value) ?? null)
  const isPlaying = computed(() => state.value === 'playing' || state.value === 'buffering')
  const isReady = computed(() => player.value !== null)

  onMounted(async () => {
    try {
      const created = await createYouTubePlayer(container.value!, videoId, {
        onStateChange,
        onError: (message) => (error.value = message),
      })
      if (unmounted) return created.destroy()
      loop = new LoopController(created)
      player.value = created
      const available = created.getAvailableRates()
      if (available.length > 0) rates.value = [...available].sort((a, b) => a - b)
      timer = setInterval(tick, TICK_MS)
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Le lecteur ne démarre pas.'
    }
  })

  onBeforeUnmount(() => {
    unmounted = true
    clearInterval(timer)
    player.value?.destroy()
  })

  function tick() {
    if (!player.value || !loop) return
    currentSec.value = player.value.getCurrentTime()
    durationSec.value = player.value.getDuration()
    title.value ||= player.value.getTitle()
    if (state.value === 'playing') loop.tick(currentSec.value)
  }

  function onStateChange(next: PlaybackState) {
    state.value = next
    // Une section qui va jusqu'au bout de la vidéo se termine par « ended », pas par un tick.
    if (next === 'ended' && active.value && loopEnabled.value) replayActive()
  }

  function syncLoop() {
    if (!loop) return
    loop.section = active.value
    loop.enabled = loopEnabled.value
    loop.leadInSec = leadInSec.value
  }

  function replayActive() {
    syncLoop()
    loop?.replay()
    player.value?.play()
  }

  function select(id: string | null) {
    activeId.value = id
    syncLoop()
    if (id) replayActive()
  }

  /** Saut libre : quitte la boucle si on en sort, sinon elle nous ramènerait aussitôt. */
  function seek(seconds: number) {
    const target = Math.min(durationSec.value, Math.max(0, seconds))
    if (loop && active.value && !loop.contains(target)) select(null)
    player.value?.seekTo(target)
    currentSec.value = target
  }

  function commit(next: Section[]) {
    sections.value = sortSections(next)
    saveSections(videoId, sections.value)
    syncLoop()
  }

  function stepRate(direction: 1 | -1) {
    const next = rates.value[rates.value.indexOf(rate.value) + direction]
    if (next === undefined) return
    rate.value = next
    player.value?.setRate(next)
  }

  function markStart() {
    // On quitte la boucle en cours pour pouvoir marquer une fin plus loin.
    select(null)
    pendingStart.value = currentSec.value
    notice.value = ''
  }

  function markEnd() {
    if (pendingStart.value === null) return
    if (currentSec.value - pendingStart.value < MIN_SECTION_SEC) {
      notice.value = 'La fin doit se trouver au moins 1 s après le début.'
      return
    }
    const section: Section = {
      id: createId(),
      name: nextName(),
      startSec: pendingStart.value,
      endSec: currentSec.value,
    }
    pendingStart.value = null
    notice.value = ''
    commit([...sections.value, section])
    select(section.id)
  }

  function nextName(): string {
    const used = new Set(sections.value.map((s) => s.name))
    let n = 1
    while (used.has(`Section ${n}`)) n++
    return `Section ${n}`
  }

  const handlers: Record<PlayerCommand, () => void> = {
    togglePlay: () => (isPlaying.value ? player.value?.pause() : player.value?.play()),
    rewind: () => seek(currentSec.value - REWIND_SEC),
    replaySection: () => {
      if (active.value) return replayActive()
      seek(0)
      player.value?.play()
    },
    nextSection: () => {
      const next = nextSectionAfter(sections.value, active.value?.startSec ?? currentSec.value)
      if (next) select(next.id)
    },
    toggleLoop: () => {
      loopEnabled.value = !loopEnabled.value
      syncLoop()
    },
    slower: () => stepRate(-1),
    faster: () => stepRate(1),
    markStart,
    markEnd,
  }

  function dispatch(command: PlayerCommand) {
    if (player.value) handlers[command]()
  }

  function setLeadIn(seconds: number) {
    leadInSec.value = seconds
    syncLoop()
  }

  function nudge(bound: 'start' | 'end', delta: number) {
    const current = active.value
    if (!current) return
    const updated = nudgeBound(current, bound, delta, durationSec.value)
    commit(sections.value.map((s) => (s.id === current.id ? updated : s)))
  }

  function rename(name: string) {
    const trimmed = name.trim()
    if (!active.value || !trimmed) return
    commit(sections.value.map((s) => (s.id === activeId.value ? { ...s, name: trimmed } : s)))
  }

  function removeActive() {
    const id = activeId.value
    if (!id) return
    activeId.value = null
    commit(sections.value.filter((s) => s.id !== id))
  }

  return {
    active, currentSec, durationSec, error, isPlaying, isReady, leadInSec, loopEnabled,
    notice, pendingStart, rate, rates, sections, title,
    dispatch, nudge, removeActive, rename, seek, select, setLeadIn,
  }
}
