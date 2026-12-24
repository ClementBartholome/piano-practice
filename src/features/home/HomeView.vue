<script setup lang="ts">
import { ref } from 'vue'
import { parseYouTubeId } from '../../domain/youtubeUrl'

// PROVISOIRE : la vraie bibliothèque de morceaux arrive à l'étape 4.
const EXAMPLES = [
  { id: '43Qx8wuQh-Y', title: "Tifa's Theme", source: 'Final Fantasy VII Remake, par vanerien' },
  { id: 'DOCJWYCdtU4', title: 'To Zanarkand', source: 'Final Fantasy X, par TutorialsByHugo' },
]
const url = ref('')
const error = ref('')

function open() {
  const id = parseYouTubeId(url.value)
  if (id) window.location.hash = `v=${id}`
  else error.value = "Ce lien ne correspond pas à une vidéo YouTube. Colle l'adresse complète de la vidéo."
}
</script>

<template>
  <main class="home">
    <h1>Que veux-tu travailler ?</h1>
    <ul>
      <li v-for="v in EXAMPLES" :key="v.id">
        <a :href="`#v=${v.id}`"><strong>{{ v.title }}</strong><span>{{ v.source }}</span></a>
      </li>
    </ul>
    <form @submit.prevent="open">
      <label for="url">Une autre vidéo YouTube</label>
      <div class="row">
        <input id="url" v-model="url" inputmode="url" autocomplete="off" placeholder="https://youtu.be/…" @input="error = ''" />
        <button type="submit" class="key">Ouvrir</button>
      </div>
      <p v-if="error" role="alert">{{ error }}</p>
    </form>
  </main>
</template>

<style scoped>
.home { max-width: 560px; margin: 0 auto; padding: 32px 20px; }
h1 { margin: 0 0 20px; font-size: 26px; line-height: 1.2; text-wrap: balance; }
ul { margin: 0 0 28px; padding: 0; list-style: none; }
li a { display: block; padding: 14px 0; border-bottom: 1px solid var(--line); color: var(--ivory); text-decoration: none; }
li strong { display: block; font-size: 18px; }
li span, label { font-size: 14px; color: var(--muted); }
.row { display: flex; gap: 8px; margin-top: 6px; }
.row input { flex: 1; min-width: 0; }
.row .key { padding: 0 18px; }
p { font-size: 14px; color: var(--felt-text); }
</style>
