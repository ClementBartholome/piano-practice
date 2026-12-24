import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  // Chemins relatifs : l'app fonctionne à la racine (VPS) comme dans un sous-dossier (GitHub Pages).
  base: './',
  plugins: [
    vue(),
    VitePWA({
      // Une nouvelle version attend l'accord de l'utilisateur : jamais de rechargement en pleine séance.
      registerType: 'prompt',
      injectRegister: false,
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff2}'] },
      // Pas d'orientation imposée : seul le lecteur est en paysage.
      manifest: {
        name: 'Piano Practice',
        short_name: 'Piano',
        description: 'Travailler le piano à partir de vidéos YouTube, section par section.',
        lang: 'fr',
        start_url: './',
        scope: './',
        display: 'standalone',
        theme_color: '#8fb3de',
        background_color: '#eceef1',
        // « Partager » depuis YouTube : les paramètres reçus sont lus dans router.ts.
        share_target: {
          action: './',
          method: 'GET',
          enctype: 'application/x-www-form-urlencoded',
          params: { title: 'title', text: 'text', url: 'url' },
        },
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
