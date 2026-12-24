import { createRouter, createWebHashHistory } from 'vue-router'
import { readSharedLink } from '../domain/youtubeUrl'
import LibraryView from '../features/library/LibraryView.vue'

// « Partager » ouvre l'app avec ses paramètres avant le #, hors de portée du routeur.
// On les convertit avant de le créer, car il lit l'adresse à ce moment-là.
const sharedLink = readSharedLink(window.location.search)
if (sharedLink) {
  const { pathname } = window.location
  window.history.replaceState(null, '', `${pathname}#/ajouter?${new URLSearchParams({ lien: sharedLink })}`)
}

// Adresses avec # : GitHub Pages ne sait servir que des fichiers existants.
export const router = createRouter({
  history: createWebHashHistory(),
  scrollBehavior: (_to, _from, saved) => saved ?? { top: 0 },
  routes: [
    { path: '/', name: 'library', component: LibraryView },
    { path: '/ajouter', name: 'add', component: () => import('../features/piece/PieceFormView.vue') },
    { path: '/morceaux/:id', name: 'piece', component: () => import('../features/piece/PieceView.vue'), props: true },
    { path: '/morceaux/:id/modifier', name: 'edit', component: () => import('../features/piece/PieceFormView.vue'), props: true },
    { path: '/morceaux/:id/jouer', name: 'practice', component: () => import('../features/practice/PracticeView.vue'), props: true },
    { path: '/:rest(.*)*', redirect: '/' },
  ],
})
