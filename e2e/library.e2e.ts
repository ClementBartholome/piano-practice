import { fakeLibrary, fill } from './library'
import { expect, PORTRAIT, test } from './test'

test.use({ viewport: PORTRAIT })
test.beforeEach(({ page }) => fill(page, fakeLibrary()))

test('un rayon se filtre, et le retour ramène à tout', async ({ page }) => {
  await page.locator('.case', { hasText: 'À revoir' }).tap()
  await expect(page.locator('.row')).toHaveCount(7)
  await expect(page.locator('.row strong').first()).toHaveText('Song of Storms') // le plus ancien
  await expect(page.locator('.current')).toHaveCount(0)
  await page.goBack()
  await expect(page.locator('.current')).toBeVisible()
})

test('la recherche est gardée en revenant d’une fiche', async ({ page }) => {
  const search = page.getByRole('searchbox')
  await search.fill('ocarina')
  await expect(page.locator('.row')).toHaveCount(2)
  await page.locator('.row').first().tap()
  await page.getByRole('button', { name: 'Retour aux morceaux' }).tap()
  await expect(search).toHaveValue('ocarina')
  await expect(page.locator('.row')).toHaveCount(2)
})

for (const way of ['bouton', 'geste'] as const) {
  test(`le défilement est retrouvé en revenant d’une fiche (${way})`, async ({ page }) => {
    await page.evaluate(() => document.fonts.ready) // leur arrivée décale la page
    await page.evaluate(() => scrollTo(0, 500))
    const top = await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => resolve(scrollY))))
    expect(top).toBeGreaterThan(400)
    const row = page.locator('.row', { hasText: "One Summer's Day" })
    await expect(row).toBeInViewport()
    await row.tap()
    await page.locator('.sheet').waitFor()
    if (way === 'geste') await page.goBack()
    else await page.getByRole('button', { name: 'Retour aux morceaux' }).tap()
    await page.locator('.library').waitFor()
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(top)
  })
}
