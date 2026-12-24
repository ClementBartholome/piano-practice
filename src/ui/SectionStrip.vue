<script setup lang="ts">
import { computed } from 'vue'
import { STATUS_LABELS, type Piece } from '../domain/piece'
import { countByStatus, describeSections } from '../domain/sections'
import ResumeMarker from './ResumeMarker.vue'

/** Au-delà, une petite bande ne distinguerait plus les sections : elle montre leur répartition. */
const MAX_SMALL_BLOCKS = 12

const props = defineProps<{ piece: Piece; letters?: boolean; resumedId?: string | null }>()
const views = computed(() => describeSections(props.piece.sections, props.piece.durationSec))
const label = computed(() =>
  views.value.map((s) => `${s.letter} ${STATUS_LABELS[s.status].toLowerCase()}`).join(', '),
)
const blocks = computed(() =>
  !props.letters && views.value.length > MAX_SMALL_BLOCKS
    ? countByStatus(views.value).map(({ status, count }) => ({ status, size: count, letter: '', isResumed: false }))
    : views.value.map((s) => ({
        status: s.status,
        size: Math.max(1, s.endSec - s.startSec),
        letter: props.letters && views.value.length <= 9 ? s.letter : '',
        isResumed: s.id === props.resumedId,
      })),
)
</script>

<template>
  <div class="strip" :class="{ dense: blocks.length > MAX_SMALL_BLOCKS, marked: resumedId }" role="img" :aria-label="`Sections : ${label}`">
    <span v-for="(b, i) in blocks" :key="i" class="block" :class="[`status-${b.status}`, { resumed: b.isResumed }]" :style="{ flexGrow: b.size }">
      <span v-if="b.letter" class="letter">{{ b.letter }}</span>
    </span>
    <ResumeMarker v-if="resumedId" />
  </div>
</template>

<style scoped>
.strip { display: flex; gap: var(--s1); }
.block { flex: 1 1 0; min-width: 6px; display: grid; place-items: center; }
/* Une section très courte garde sa lettre lisible. */
.block:has(.letter) { min-width: 18px; }
.dense { gap: 1px; }
.dense .block { min-width: 3px; }

/* Debout sur la section reprise, sans dépasser de la bande ni descendre jusqu'à sa lettre. */
.marked { position: relative; margin-top: calc(var(--u) * 21); }
.resumed { anchor-name: --resumed; }
.marker { bottom: calc(100% - var(--u) * 3); left: clamp(0px, anchor(--resumed center) - var(--u) * 9, 100% - var(--u) * 18); }
@supports not (anchor-name: --resumed) {
  .marked { margin-top: 0; }
  .marker { display: none; }
}
</style>
