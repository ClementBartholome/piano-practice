<script setup lang="ts">
// Dessins sur une grille de 12 × 12 : nets à 12, 24, 36 ou 48 px seulement.
const PATHS = {
  play: '<path d="M2 1h2v1h-2zM2 2h4v1h-4zM2 3h6v1h-6zM2 4h8v1h-8zM2 5h9v1h-9zM2 6h9v1h-9zM2 7h8v1h-8zM2 8h6v1h-6zM2 9h4v1h-4zM2 10h2v1h-2z"/>',
  pause: '<path d="M2 1h3v1h-3zM7 1h3v1h-3zM2 2h3v1h-3zM7 2h3v1h-3zM2 3h3v1h-3zM7 3h3v1h-3zM2 4h3v1h-3zM7 4h3v1h-3zM2 5h3v1h-3zM7 5h3v1h-3zM2 6h3v1h-3zM7 6h3v1h-3zM2 7h3v1h-3zM7 7h3v1h-3zM2 8h3v1h-3zM7 8h3v1h-3zM2 9h3v1h-3zM7 9h3v1h-3zM2 10h3v1h-3zM7 10h3v1h-3z"/>',
  replay: '<path d="M4 1h4v1h-4zM10 1h2v1h-2zM2 2h8v1h-8zM11 2h1v1h-1zM2 3h2v1h-2zM8 3h4v1h-4zM1 4h2v1h-2zM6 4h6v1h-6zM1 5h2v1h-2zM1 6h2v1h-2zM9 6h2v1h-2zM1 7h2v1h-2zM9 7h2v1h-2zM2 8h2v1h-2zM8 8h2v1h-2zM2 9h8v1h-8zM4 10h4v1h-4z"/>',
  undo: '<path d="M3 1h1v1h-1zM2 2h2v1h-2zM1 3h9v1h-9zM0 4h10v1h-10zM1 5h2v1h-2zM8 5h3v1h-3zM2 6h1v1h-1zM9 6h2v1h-2zM9 7h2v1h-2zM9 8h2v1h-2zM2 9h7v1h-7zM2 10h6v1h-6z"/>',
  cut: '<path d="M0 1h2v1h-2zM9 1h2v1h-2zM0 2h3v1h-3zM8 2h3v1h-3zM0 3h1v1h-1zM2 3h1v1h-1zM7 3h3v1h-3zM1 4h3v1h-3zM6 4h3v1h-3zM4 5h4v1h-4zM5 6h2v1h-2zM3 7h6v1h-6zM1 8h3v1h-3zM5 8h2v1h-2zM8 8h3v1h-3zM0 9h1v1h-1zM3 9h1v1h-1zM8 9h1v1h-1zM11 9h1v1h-1zM0 10h1v1h-1zM3 10h1v1h-1zM8 10h1v1h-1zM11 10h1v1h-1zM1 11h2v1h-2zM9 11h2v1h-2z"/>',
  close: '<path d="M1 1h2v1h-2zM9 1h2v1h-2zM1 2h3v1h-3zM8 2h3v1h-3zM2 3h3v1h-3zM7 3h3v1h-3zM3 4h6v1h-6zM4 5h4v1h-4zM4 6h4v1h-4zM3 7h6v1h-6zM2 8h3v1h-3zM7 8h3v1h-3zM1 9h3v1h-3zM8 9h3v1h-3zM1 10h2v1h-2zM9 10h2v1h-2z"/>',
  back: '<path d="M7 1h2v1h-2zM6 2h3v1h-3zM5 3h3v1h-3zM4 4h3v1h-3zM3 5h3v1h-3zM3 6h3v1h-3zM4 7h3v1h-3zM5 8h3v1h-3zM6 9h3v1h-3zM7 10h2v1h-2z"/>',
  plus: '<path d="M5 1h2v1h-2zM5 2h2v1h-2zM5 3h2v1h-2zM5 4h2v1h-2zM1 5h10v1h-10zM1 6h10v1h-10zM5 7h2v1h-2zM5 8h2v1h-2zM5 9h2v1h-2zM5 10h2v1h-2z"/>',
  search: '<path d="M3 1h4v1h-4zM2 2h2v1h-2zM6 2h2v1h-2zM1 3h2v1h-2zM7 3h2v1h-2zM1 4h2v1h-2zM7 4h2v1h-2zM1 5h2v1h-2zM7 5h2v1h-2zM1 6h2v1h-2zM7 6h2v1h-2zM2 7h2v1h-2zM6 7h2v1h-2zM3 8h5v1h-5zM7 9h3v1h-3zM8 10h3v1h-3zM9 11h2v1h-2z"/>',
  install: '<path d="M5 0h2v1h-2zM5 1h2v1h-2zM5 2h2v1h-2zM5 3h2v1h-2zM2 4h2v1h-2zM5 4h2v1h-2zM8 4h2v1h-2zM3 5h6v1h-6zM4 6h4v1h-4zM5 7h2v1h-2zM0 9h2v1h-2zM10 9h2v1h-2zM0 10h12v1h-12zM0 11h12v1h-12z"/>',
  check: '<path d="M10 2h2v1h-2zM9 3h3v1h-3zM8 4h3v1h-3zM0 5h2v1h-2zM7 5h3v1h-3zM0 6h3v1h-3zM6 6h3v1h-3zM1 7h3v1h-3zM5 7h3v1h-3zM2 8h5v1h-5zM3 9h3v1h-3zM4 10h1v1h-1z"/>',
  edit: '<path d="M8 0h2v1h-2zM7 1h4v1h-4zM6 2h2v1h-2zM9 2h3v1h-3zM5 3h2v1h-2zM9 3h2v1h-2zM4 4h2v1h-2zM8 4h2v1h-2zM3 5h2v1h-2zM7 5h2v1h-2zM2 6h2v1h-2zM6 6h2v1h-2zM1 7h2v1h-2zM5 7h2v1h-2zM1 8h5v1h-5zM1 9h4v1h-4zM0 10h3v1h-3z"/>',
  trash: '<path d="M4 0h4v1h-4zM4 1h1v1h-1zM7 1h1v1h-1zM1 2h10v1h-10zM1 3h10v1h-10zM2 4h1v1h-1zM9 4h1v1h-1zM2 5h1v1h-1zM4 5h1v1h-1zM7 5h1v1h-1zM9 5h1v1h-1zM2 6h1v1h-1zM4 6h1v1h-1zM7 6h1v1h-1zM9 6h1v1h-1zM2 7h1v1h-1zM4 7h1v1h-1zM7 7h1v1h-1zM9 7h1v1h-1zM2 8h1v1h-1zM4 8h1v1h-1zM7 8h1v1h-1zM9 8h1v1h-1zM2 9h1v1h-1zM9 9h1v1h-1zM2 10h8v1h-8z"/>',
  rise: '<path d="M4 1h7v1h-7zM4 2h7v1h-7zM8 3h3v1h-3zM7 4h4v1h-4zM6 5h2v1h-2zM9 5h2v1h-2zM5 6h2v1h-2zM9 6h2v1h-2zM4 7h2v1h-2zM9 7h2v1h-2zM3 8h2v1h-2zM2 9h2v1h-2zM1 10h2v1h-2z"/>',
  note: '<path d="M5 0h2v1h-2zM5 1h3v1h-3zM5 2h4v1h-4zM5 3h2v1h-2zM8 3h2v1h-2zM5 4h2v1h-2zM9 4h2v1h-2zM5 5h2v1h-2zM9 5h2v1h-2zM5 6h2v1h-2zM2 7h5v1h-5zM1 8h6v1h-6zM1 9h6v1h-6zM2 10h4v1h-4z"/>',
}
withDefaults(defineProps<{ name: keyof typeof PATHS; size?: 12 | 24 | 36 | 48 }>(), { size: 24 })
</script>

<template>
  <!-- Contenu fixe défini ci-dessus, jamais une donnée. -->
  <svg
    class="icon" aria-hidden="true" viewBox="0 0 12 12" :width="size" :height="size" fill="currentColor"
    shape-rendering="crispEdges" v-html="PATHS[name]"
  />
</template>

<style scoped>
.icon { flex: none; }
</style>
