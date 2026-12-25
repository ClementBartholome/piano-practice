import type { Page } from '@playwright/test'
import { fakeLibrary, fill, readPiece, section } from './library'
import { expect, LANDSCAPE, open, startPlaying, test } from './test'

test.use({ viewport: LANDSCAPE })

const looped = (page: Page) => page.locator('.roll .block[aria-pressed=true]').allInnerTexts().then((all) => all.join('').replace(/\s/g, ''))
const takeSeeks = (page: Page) => page.evaluate(() => window.seeks.splice(0).map(([, to]) => to))

test('la vidéo garde sa taille et les boutons restent assez grands', async ({ page }) => {
  await fill(page, fakeLibrary())
  await open(page, '/morceaux/p0/jouer?section=p0s1')
  await startPlaying(page)
  const video = await page.locator('iframe').boundingBox()
  expect([video!.width, video!.height].map(Math.round)).toEqual([624, 351])
  for (const button of await page.locator('.controls button').all()) {
    const { width, height } = (await button.boundingBox())!
    expect(Math.min(width, height), (await button.getAttribute('aria-label')) ?? '').toBeGreaterThanOrEqual(44)
  }
})

test('la boucle revient avant la section, et s’étend aux suivantes', async ({ page }) => {
  const data = fakeLibrary()
  const piece = data.pieces[0]!
  data.pieces[0] = {
    ...piece, durationSec: 200, leadInSec: 1, lastSectionId: null,
    sections: [section('a', 0), section('b', 20, { rate: 0.75, progressive: true }), section('c', 22), section('d', 24, { rate: 0.5 }), section('e', 60)],
  }
  await fill(page, data)
  await open(page, '/morceaux/p0/jouer?section=b')
  await startPlaying(page)
  expect(await looped(page)).toBe('B')
  const rate = page.locator('.rate')
  await expect(rate).toHaveAttribute('aria-label', 'Vitesse : 0,75×, progressive')

  await page.locator('.extend').tap()
  expect(await looped(page)).toBe('BC')
  await takeSeeks(page)
  // De 19 à 24 s à 0,75×, soit 6,7 s : le retour se fait une seconde avant B.
  await expect.poll(() => takeSeeks(page), { timeout: 9000 }).toEqual([19])

  await page.locator('.extend').tap()
  expect(await looped(page)).toBe('BCD')
  await expect(rate).toHaveAttribute('aria-label', 'Vitesse : 0,5×') // celle de la plus lente

  await page.locator('.roll .block').nth(2).tap()
  expect(await looped(page)).toBe('C')
  // L'enchaînement ne change ni les sections, ni leurs vitesses.
  expect((await readPiece(page, 'p0')).sections.map((s) => s.rate)).toEqual([1, 0.75, 1, 0.5, 1])
})

test('↑ ↓ changent de section, dans le lecteur comme dans la découpe', async ({ page }) => {
  await fill(page, fakeLibrary())
  await open(page, '/morceaux/p0/jouer?section=p0s1')
  await startPlaying(page)
  await takeSeeks(page)
  await page.keyboard.press('ArrowDown')
  expect(await looped(page)).toBe('C')
  expect(await takeSeeks(page)).toEqual([58]) // 60 s, moins l'élan

  await page.getByRole('button', { name: 'Découper en sections' }).tap()
  await takeSeeks(page)
  await page.keyboard.press('ArrowDown')
  await expect(page.locator('.badge')).toHaveText('D')
  expect(await takeSeeks(page)).toEqual([90]) // pas d'élan dans la découpe
})

test('la découpe se renomme, se supprime et s’annule', async ({ page }) => {
  await fill(page, fakeLibrary())
  await open(page, '/morceaux/p1/jouer?mode=decouper')
  const blocks = page.locator('.frieze .block')
  await expect(page.locator('.toggle')).toBeEnabled()
  await expect(page.locator('.undo')).toBeDisabled()
  await blocks.nth(1).tap()
  await page.locator('.cut-panel input').fill('Refrain')
  await page.locator('.cut-panel input').blur()
  await expect(blocks.nth(1)).toHaveText('B Refrain')
  await page.getByRole('button', { name: 'Supprimer la section B' }).tap()
  await expect(blocks).toHaveCount(4)
  await page.locator('.undo').tap()
  await expect(blocks).toHaveCount(5)
  await expect(page.locator('.undo')).toBeDisabled()
  await expect.poll(async () => (await readPiece(page, 'p1')).sections.map((s) => s.name)).toEqual(['', 'Refrain', '', '', ''])
})

test('le bilan enregistre l’avancement choisi', async ({ page }) => {
  await fill(page, fakeLibrary())
  await open(page, '/morceaux/p0/jouer?section=p0s2')
  await startPlaying(page)
  // Un tour complet : de 58 à 90 s, presque tout par pas de 5 s.
  await takeSeeks(page)
  for (let i = 0; i < 5; i++) await page.getByRole('button', { name: 'Avancer de 5 secondes' }).tap()
  await expect.poll(async () => (await takeSeeks(page)).at(-1), { timeout: 12_000 }).toBe(58)
  await page.getByRole('button', { name: /^Terminer la séance/ }).tap()
  await page.getByRole('group', { name: 'Avancement de Section C' }).getByRole('button', { name: 'Maîtrisée' }).tap()
  await page.getByRole('button', { name: 'Enregistrer' }).tap()
  await expect(page.locator('main.sheet .line .text').nth(2)).toContainText('Maîtrisée')
  expect((await readPiece(page, 'p0')).sections[2]!.status).toBe('mastered')
})
