<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { parseYouTubeId } from './domain/youtubeUrl'
import HomeView from './features/home/HomeView.vue'
import PracticeView from './features/practice/PracticeView.vue'

// PROVISOIRE : vue-router prendra le relais avec la bibliothèque, à l'étape 4.
const readId = () => parseYouTubeId(new URLSearchParams(location.hash.slice(1)).get('v') ?? '')
const videoId = ref(readId())
const onHashChange = () => (videoId.value = readId())
onMounted(() => window.addEventListener('hashchange', onHashChange))
onBeforeUnmount(() => window.removeEventListener('hashchange', onHashChange))
</script>

<template>
  <PracticeView v-if="videoId" :key="videoId" :video-id="videoId" />
  <HomeView v-else />
</template>
