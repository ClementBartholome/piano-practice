<script setup lang="ts">
import { computed } from 'vue'
import { STATUS_LABELS, type Piece } from '../domain/piece'
import { countByStatus, describeSections } from '../domain/sections'

/** Au-delà, une petite bande ne distinguerait plus les sections : elle montre leur répartition. */
const MAX_SMALL_BLOCKS = 12

const props = defineProps<{ piece: Piece; letters?: boolean }>()
const views = computed(() => describeSections(props.piece.sections, props.piece.durationSec))
const label = computed(() =>
  views.value.map((s) => `${s.letter} ${STATUS_LABELS[s.status].toLowerCase()}`).join(', '),
)
const blocks = computed(() =>
  !props.letters && views.value.length > MAX_SMALL_BLOCKS
    ? countByStatus(views.value).map(({ status, count }) => ({ status, size: count, letter: '' }))
    : views.value.map((s) => ({
        status: s.status,
        size: Math.max(1, s.endSec - s.startSec),
        letter: props.letters && views.value.length <= 9 ? s.letter : '',
      })),
)
</script>

<template>
  <div class="strip" :class="{ dense: blocks.length > MAX_SMALL_BLOCKS }" role="img" :aria-label="`Sections : ${label}`">
    <span v-for="(b, i) in blocks" :key="i" class="block" :class="`status-${b.status}`" :style="{ flexGrow: b.size }">
      <span v-if="b.letter" class="letter">{{ b.letter }}</span>
    </span>
  </div>
</template>

<style scoped>
.strip { display: flex; gap: 3px; }
.block { flex: 1 1 0; min-width: 6px; display: grid; place-items: center; }
/* Une section très courte garde sa lettre lisible. */
.block:has(.letter) { min-width: 18px; }
.dense { gap: 1px; }
.dense .block { min-width: 3px; }
</style>
