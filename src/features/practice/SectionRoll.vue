<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { STATUS_LABELS } from '../../domain/piece'
import { sectionAt, type SectionView } from '../../domain/sections'

const props = defineProps<{
  sections: SectionView[]
  /** Sections en boucle, dans l'ordre. Vide : le morceau se joue en entier. */
  loopIds: string[]
  currentSec: number
  leadInSec: number
  disabled: boolean
}>()
const emit = defineEmits<{ select: [id: string] }>()

const lengthOf = (s: SectionView) => Math.max(1, s.endSec - s.startSec)
const playing = computed(() => sectionAt(props.sections, props.currentSec))
const cursor = computed(() => {
  const s = playing.value
  return s ? `${Math.min(100, ((props.currentSec - s.startSec) / lengthOf(s)) * 100)}%` : '0%'
})
/** L'élan se dessine à la fin de la section qui précède la boucle. */
const leadIn = computed(() => {
  const index = props.sections.findIndex((s) => s.id === props.loopIds[0])
  const before = props.sections[index - 1]
  if (!before || props.leadInSec === 0) return null
  return { id: before.id, height: `${Math.min(100, (props.leadInSec / lengthOf(before)) * 100)}%` }
})

// --- Garder la boucle, ou à défaut la section jouée, à l'écran quand la frise dépasse
/** De quoi deviner la section voisine, et voir la fin de l'élan. */
const PEEK_PX = 24
const roll = ref<HTMLElement | null>(null)
/** Section jouée, sauf si une boucle tourne et qu'elle n'en fait pas partie : pendant l'élan, par exemple. */
const followedId = computed(() => {
  const playedId = playing.value?.id
  return playedId && props.loopIds.includes(playedId) ? playedId : (props.loopIds[0] ?? playedId)
})

function reveal(behavior: ScrollBehavior) {
  const nav = roll.value
  if (!nav) return
  const blockOf = (id?: string) =>
    nav.children[props.sections.findIndex((s) => s.id === id)] as HTMLElement | undefined
  const followed = blockOf(followedId.value)
  if (!followed) return
  let first = blockOf(props.loopIds[0]) ?? followed
  let last = blockOf(props.loopIds.at(-1)) ?? followed
  // Boucle plus haute que l'écran : on suit la section jouée.
  if (last.offsetTop + last.offsetHeight - first.offsetTop + 2 * PEEK_PX > nav.clientHeight) first = last = followed
  // Pas de scrollIntoView : il ferait aussi défiler la page.
  const top = first.offsetTop - nav.offsetTop - PEEK_PX
  const bottom = last.offsetTop + last.offsetHeight - nav.offsetTop + PEEK_PX - nav.clientHeight
  if (nav.scrollTop > top) nav.scrollTo({ top, behavior })
  else if (nav.scrollTop < bottom) nav.scrollTo({ top: bottom, behavior })
}

watch([() => props.loopIds.join(), followedId], () => reveal('smooth'), { flush: 'post' })
// L'entrée en plein écran change la hauteur après le montage. Au départ, l'observateur se déclenche aussi.
const resize = new ResizeObserver(() => reveal('instant'))
onMounted(() => resize.observe(roll.value!))
onBeforeUnmount(() => resize.disconnect())
</script>

<template>
  <nav ref="roll" class="roll" aria-label="Sections">
    <button
      v-for="s in sections" :key="s.id" type="button" class="block"
      :class="{ active: loopIds.includes(s.id), first: s.id === loopIds[0], last: s.id === loopIds.at(-1) }"
      :style="{ flexGrow: lengthOf(s) }" :disabled="disabled" :aria-pressed="loopIds.includes(s.id)"
      :aria-label="`${s.label}, ${STATUS_LABELS[s.status].toLowerCase()}${loopIds.includes(s.id) ? ', en boucle' : ''}`"
      @click="emit('select', s.id)"
    >
      <span v-if="leadIn?.id === s.id" class="lead" :style="{ height: leadIn.height }" />
      {{ s.letter }}
      <span v-if="playing?.id === s.id" class="cursor" :style="{ top: cursor }" />
    </button>
  </nav>
</template>

<style scoped>
.roll { display: flex; flex-direction: column; gap: 3px; min-height: 0; overflow-y: auto; scrollbar-width: none; }
.block {
  position: relative; flex: 1 0 44px; display: grid; place-items: center; overflow: hidden;
  border-radius: 4px; background: var(--roll); color: var(--light); font-size: 19px; font-weight: 600;
}
.block:focus-visible { outline-offset: -3px; }
/* Les sections enchaînées se touchent : une seule boucle, donc un seul bloc. */
.active { border-radius: 0; background: var(--piece); color: var(--ink); font-size: 24px; font-weight: 750; }
.active:not(.first) { margin-top: -3px; }
/* Assez haut pour que les barres de reprise encadrent la lettre sans la toucher. */
.first, .last { flex-basis: 60px; }
.first { border-top-left-radius: 4px; border-top-right-radius: 4px; }
.last { border-bottom-left-radius: 4px; border-bottom-right-radius: 4px; }

/* Barres de reprise, comme sur une partition : trait épais, trait fin, deux points. */
.first::before, .last::after {
  content: ''; position: absolute; left: 0; right: 0; height: 12px;
  background:
    linear-gradient(var(--ink) 0 0) 0 0 / 100% 4px,
    linear-gradient(var(--ink) 0 0) 0 6px / 100% 1.5px,
    radial-gradient(circle, var(--ink) 1.7px, transparent 2px) calc(50% - 7px) 8px / 4px 4px,
    radial-gradient(circle, var(--ink) 1.7px, transparent 2px) calc(50% + 7px) 8px / 4px 4px;
  background-repeat: no-repeat;
}
.first::before { top: 0; }
.last::after { bottom: 0; transform: scaleY(-1); }
.lead {
  position: absolute; left: 0; right: 0; bottom: 0; min-height: 8px;
  background: repeating-linear-gradient(135deg, var(--piece) 0 3px, transparent 3px 7px);
}
.cursor { position: absolute; left: 0; right: 0; height: 3px; margin-top: -1px; background: #fff; box-shadow: 0 0 0 1px rgb(20 22 27 / 0.5); z-index: 1; }
/* Le contour clair le détache des barres de reprise et de la lettre. */
.active .cursor { background: var(--ink); box-shadow: 0 0 0 1.5px var(--light); }
</style>
