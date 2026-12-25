import { fakeLibrary, fill, readPiece } from './library'
import { expect, open, PORTRAIT, practiceEnough, startPlaying, test } from './test'

test.use({ viewport: PORTRAIT })
test.beforeEach(({ page }) => fill(page, fakeLibrary()))

test('supprimer une section annonce l’effet, puis fond son passage dans la précédente', async ({ page }) => {
  await open(page, '/morceaux/p1')
  await page.getByRole('button', { name: 'Modifier la section B' }).tap()
  await page.getByRole('button', { name: 'Supprimer la section' }).tap()
  await expect(page.locator('.effect')).toContainText(/de 0:30 à 1:00, rejoindra la section A, qui passera «\s?en cours\s?»/)
  await page.getByRole('button', { name: 'Supprimer', exact: true }).tap()
  await expect(page.locator('.line')).toHaveCount(4)
  await expect(page.locator('.line .text').first()).toContainText('En cours')
  expect((await readPiece(page, 'p1')).sections.map((s) => s.startSec)).toEqual([0, 60, 90, 120])
})

test('les notes montent une seule fois quand le morceau devient appris', async ({ page }) => {
  await open(page, '/morceaux/p0')
  await expect(page.locator('.actions .piece')).toHaveText('Reprendre à la section E')
  await expect(page.locator('.sheet .marker')).toHaveCount(1)
  await page.locator('.mark').first().tap()
  await page.getByRole('button', { name: 'Tout le morceau est maîtrisé' }).tap()
  await expect(page.locator('.cheer')).toBeVisible()
  await expect(page.locator('.cheer')).toHaveCount(0)

  await page.locator('.mark').first().tap()
  await page.getByRole('button', { name: 'Maîtrisée', exact: true }).tap()
  await expect(page.locator('dialog[open]')).toHaveCount(0)
  await expect(page.locator('.cheer')).toHaveCount(0)
})

test('le geste retour quitte sans bilan si rien n’a été joué', async ({ page }) => {
  await open(page, '/morceaux/p1')
  await page.locator('.row').first().tap()
  await expect(page.getByRole('button', { name: 'Lecture' })).toBeEnabled()
  await page.goBack()
  await expect(page).toHaveURL(/#\/morceaux\/p1$/)
})

test('le geste retour en séance passe par le bilan, puis par la fiche', async ({ page }) => {
  await page.getByText('Clair de lune').tap()
  await page.locator('.row').first().tap()
  await startPlaying(page)
  await practiceEnough(page)
  await page.goBack().catch(() => {}) // le lecteur annule la navigation
  await expect(page.locator('.summary-panel')).toBeVisible()
  await page.getByRole('button', { name: 'Continuer' }).tap()
  await expect(page.locator('.summary-panel')).toHaveCount(0)
  await page.goBack().catch(() => {})
  await page.getByRole('button', { name: 'Enregistrer' }).tap()
  await expect(page).toHaveURL(/#\/morceaux\/p1$/)
  await page.goBack()
  await expect(page.locator('.current')).toBeVisible()
})
