import { test as base, expect, type Page } from '@playwright/test'
import { fakeYouTube } from './fakeYouTube'

export { expect }

export const PORTRAIT = { width: 360, height: 800 }
export const LANDSCAPE = { width: 800, height: 360 }

/** Faux YouTube partout, et aucune erreur JavaScript tolérée. */
export const test = base.extend<{ guard: void }>({
  guard: [
    async ({ context, page }, use) => {
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))
      await fakeYouTube(context)
      await use()
      expect(errors, 'erreurs JavaScript').toEqual([])
    },
    { auto: true },
  ],
})

/** Ouvre une adresse de l'app en repartant de zéro, comme un lien direct. */
export async function open(page: Page, path: string): Promise<void> {
  await page.goto(`/#${path}`)
  await page.reload()
}

export async function startPlaying(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Lecture' }).tap()
  await page.getByRole('button', { name: 'Pause' }).waitFor()
}

/** Le bilan ne s'ouvre au geste retour qu'après 5 secondes de pratique. */
export const practiceEnough = (page: Page) => page.waitForTimeout(6000)
