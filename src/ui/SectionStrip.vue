<script setup lang="ts">
import { computed } from 'vue'
import { STATUS_LABELS, type Piece } from '../domain/piece'
import { describeSections } from '../domain/sections'

const props = defineProps<{ piece: Piece; letters?: boolean }>()
const views = computed(() => describeSections(props.piece.sections, props.piece.durationSec))
const label = computed(() =>
  views.value.map((s) => `${s.letter} ${STATUS_LABELS[s.status].toLowerCase()}`).join(', '),
)
</script>

<template>
  <div class="strip" role="img" :aria-label="`Sections : ${label}`">
    <span
      v-for="s in views" :key="s.id" class="block" :class="`status-${s.status}`"
      :style="{ flexGrow: Math.max(1, s.endSec - s.startSec) }"
    >
      <span v-if="letters && views.length <= 9" class="letter">{{ s.letter }}</span>
    </span>
  </div>
</template>

<style scoped>
.strip { display: flex; gap: 3px; }
.block { flex: 1 1 0; min-width: 5px; display: grid; place-items: center; border-radius: 3px; font-weight: 700; }
</style>
