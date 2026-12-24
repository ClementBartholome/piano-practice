<script setup lang="ts">
const PATHS = {
  play: '<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>',
  pause: '<path d="M8 4v16M16 4v16" stroke-width="5" stroke-linecap="butt"/>',
  replay: '<path d="M5 12a7.3 7.3 0 1 0 2.3-5.3L4.3 9.5M4.3 4.3v5.2h5.2"/>',
  undo: '<path d="M9 14.500l-5-5 5-5M4 9.500h10.500a5 5 0 0 1 0 10H11"/>',
  cut: '<circle cx="6" cy="6" r="2.7"/><circle cx="6" cy="18" r="2.7"/><path d="M8.3 7.6 20 17M8.3 16.4 20 7"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/>',
  install: '<path d="M12 4v11M7 10.500l5 5 5-5M5 20h14"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/>',
  trash: '<path d="M4 6.500h16M9 6.500V4h6v2.500M6 6.500l1 13.500h10l1-13.500M10 10.500v5.500M14 10.500v5.500"/>',
  rise: '<path d="M5 17 17 5M8 5h9v9"/>',
}
withDefaults(defineProps<{ name: keyof typeof PATHS; size?: number }>(), { size: 24 })
</script>

<template>
  <!-- Contenu fixe défini ci-dessus, jamais une donnée. -->
  <svg
    class="icon" aria-hidden="true" viewBox="0 0 24 24" :width="size" :height="size" fill="none"
    stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" v-html="PATHS[name]"
  />
</template>

<style scoped>
.icon { flex: none; }
</style>
