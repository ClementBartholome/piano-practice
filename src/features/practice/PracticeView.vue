<script setup lang="ts">
import { onMounted, shallowRef } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { Piece } from '../../domain/piece'
import { resumeSection } from '../../domain/repertoire'
import { pieces } from '../../infrastructure/storage'
import PracticeStage from './PracticeStage.vue'
import type { PracticeOptions } from './usePractice'

const props = defineProps<{ id: string }>()
const route = useRoute()
const router = useRouter()
const loaded = shallowRef<{ piece: Piece; options: PracticeOptions } | null>(null)

onMounted(async () => {
  const piece = await pieces.get(props.id)
  if (!piece) return router.replace({ name: 'library' })
  loaded.value = {
    piece,
    options: {
      mode: route.query.mode === 'decouper' ? 'cut' : 'play',
      sectionId: route.query.section === 'toutes' ? null : pickSection(piece, route.query.section),
    },
  }
})

function pickSection(piece: Piece, asked: unknown): string {
  return (piece.sections.find((s) => s.id === asked) ?? resumeSection(piece)).id
}
</script>

<template>
  <PracticeStage v-if="loaded" :initial="loaded.piece" :options="loaded.options" />
</template>
