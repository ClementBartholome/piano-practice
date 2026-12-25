import type { Page } from '@playwright/test'
import { fakeLibrary, fill } from './library'
import { expect, open, test } from './test'

const WIDTHS = [320, 360, 411]

/**
 * Compte les bords de boutons et de fenêtres où un pixel clair dépasse du cadre sombre.
 * Le défaut n'apparaît qu'à une densité non entière, comme celle du téléphone.
 */
async function countHalos(page: Page): Promise<number> {
  const boxes = await page.evaluate(() =>
    [...document.querySelectorAll('.pix-btn, .pix-win')].filter((e) => e.getClientRects().length).map((e) => {
      const r = e.getBoundingClientRect()
      return [r.x, r.y + scrollY, r.width, r.height].map((v) => v * devicePixelRatio) as [number, number, number, number]
    }),
  )
  expect(boxes.length).toBeGreaterThan(3)
  const png = (await page.screenshot({ fullPage: true })).toString('base64')
  return page.evaluate(
    async ({ png, boxes }) => {
      const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob())
      const context = new OffscreenCanvas(image.width, image.height).getContext('2d')!
      context.drawImage(image, 0, 0)
      const light = (x: number, y: number) => {
        const [r, g, b] = context.getImageData(x, y, 1, 1).data
        return r! + g! + b!
      }
      const STEPS = [0, 1, 2, 3]
      let halos = 0
      for (const [x, y, w, h] of boxes) {
        const cx = Math.round(x + w / 3)
        const cy = Math.round(y + h / 2)
        // Chaque côté se lit vers l'intérieur, à partir du dernier pixel du fond.
        const sides = [
          STEPS.map((i) => light(cx, Math.floor(y) - 1 + i)),
          STEPS.map((i) => light(cx, Math.ceil(y + h) - i)),
          STEPS.map((i) => light(Math.floor(x) - 1 + i, cy)),
          STEPS.map((i) => light(Math.ceil(x + w) - i, cy)),
        ]
        // Plus clair que le fond avant lui et que le cadre sombre après lui.
        halos += sides.filter((s) => [1, 2].some((i) => s[i]! > s[0]! + 25 && s[i]! > s[i + 1]! + 25 && s[i + 1]! < 110)).length
      }
      return halos
    },
    { png, boxes },
  )
}

test.describe('à la densité du téléphone', () => {
  test.use({ viewport: { width: 411, height: 914 }, deviceScaleFactor: 2.625 })

  test('aucun filet clair autour des boutons et des fenêtres', async ({ page }) => {
    await fill(page, fakeLibrary())
    expect(await countHalos(page), 'bibliothèque').toBe(0)
    await open(page, '/morceaux/p0')
    await page.locator('.sheet').waitFor()
    expect(await countHalos(page), 'fiche').toBe(0)
  })
})

for (const width of WIDTHS) {
  test.describe(`à ${width} px de large`, () => {
    test.use({ viewport: { width, height: 800 } })

    test('rien ne déborde', async ({ page }) => {
      await fill(page, fakeLibrary())
      for (const path of ['/', '/?rayon=review', '/morceaux/p0', '/morceaux/p0/modifier', '/ajouter']) {
        await open(page, path)
        await page.locator('.night').waitFor()
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), path).toBe(0)
      }
    })
  })
}
