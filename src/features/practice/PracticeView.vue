<script setup lang="ts">
import { onMounted, shallowRef } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { Piece } from '../../domain/piece'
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
  const known = (id: unknown) => piece.sections.find((s) => s.id === id)?.id
  return known(asked) ?? known(piece.lastSectionId) ?? piece.sections[0]!.id
}
</script>

<template>
  <PracticeStage v-if="loaded" :initial="loaded.piece" :options="loaded.options" />
</template>
