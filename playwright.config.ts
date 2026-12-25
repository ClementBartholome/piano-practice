import { existsSync } from 'node:fs'
import { defineConfig } from '@playwright/test'

// Les sessions cloud fournissent déjà un Chromium. Ailleurs, Playwright utilise celui qu'il a installé.
const CLOUD_CHROMIUM = '/opt/pw-browsers/chromium'

/** Teste l'app construite (`dist`), celle qui part en ligne : lancer `npm run build` avant. */
export default defineConfig({
  testDir: 'e2e',
  testMatch: '*.e2e.ts', // hors des noms que Vitest ramasse
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:4196',
    hasTouch: true,
    isMobile: true,
    actionTimeout: 6000,
    // Un service worker servirait les fichiers à la place des tests. Seul pwa.e2e.ts l'autorise.
    serviceWorkers: 'block',
    launchOptions: existsSync(CLOUD_CHROMIUM) ? { executablePath: CLOUD_CHROMIUM } : {},
  },
  webServer: {
    command: 'npm run preview -- --port 4196 --strictPort',
    url: 'http://localhost:4196',
  },
})
