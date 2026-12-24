<script setup lang="ts">
import pose1 from '../assets/conductor-1.svg'
import pose2 from '../assets/conductor-2.svg'
</script>

<template>
  <!-- Le petit chef d'orchestre désigne la section où reprendra le gros bouton, qui le dit déjà en toutes lettres. -->
  <span class="marker" aria-hidden="true"><img :src="pose1" alt="" /><img :src="pose2" alt="" /></span>
</template>

<style scoped>
.marker { position: absolute; width: calc(var(--u) * 18); height: calc(var(--u) * 24); pointer-events: none; }
img { position: absolute; inset: 0; width: 100%; height: 100%; image-rendering: pixelated; animation: pose 1.2s steps(1, end) infinite; }
/* Les deux poses se relaient. Sans animation, la première reste seule. */
img + img { visibility: hidden; animation-delay: -0.6s; }
@keyframes pose { 0% { visibility: visible; } 50%, 100% { visibility: hidden; } }
@media (prefers-reduced-motion: reduce) { img { animation: none; } }
</style>
