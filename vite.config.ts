import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // Chemins relatifs : l'app fonctionne à la racine (VPS) comme dans un sous-dossier (GitHub Pages).
  base: './',
  plugins: [vue()],
})
