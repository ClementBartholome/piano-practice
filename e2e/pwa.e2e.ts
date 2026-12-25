import { existsSync, readFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { extname, join } from 'node:path'
import { expect, PORTRAIT, startPlaying, test } from './test'

test.use({ viewport: PORTRAIT, serviceWorkers: 'allow' })

const BASE = '/piano-practice/' // un sous-dossier, comme sur GitHub Pages
const TYPES: Record<string, string> = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json',
}

let server: Server
let url: string
/** Un service worker modifié d'un octet suffit à simuler un déploiement. */
let isRedeployed: boolean

test.beforeEach(async () => {
  isRedeployed = false
  server = createServer((request, response) => {
    const path = new URL(request.url!, 'http://localhost').pathname
    const name = path.slice(BASE.length) || 'index.html'
    const file = join('dist', name)
    if (!path.startsWith(BASE) || !existsSync(file)) return void response.writeHead(404).end()
    response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? '', 'cache-control': 'max-age=0' })
    response.write(readFileSync(file))
    response.end(isRedeployed && name === 'sw.js' ? '\n// nouvelle version' : '')
  })
  await new Promise<void>((resolve) => server.listen(0, resolve))
  url = `http://localhost:${(server.address() as AddressInfo).port}${BASE}`
})

test.afterEach(() => {
  server.closeAllConnections()
  server.close()
})

test('l’app s’ouvre hors ligne', async ({ page, context }) => {
  await page.goto(url)
  await page.evaluate(async () => {
    const worker = (await navigator.serviceWorker.ready).active!
    while (worker.state !== 'activated') await new Promise((resolve) => setTimeout(resolve, 50))
  })
  await context.setOffline(true)
  await page.reload()
  await expect(page.locator('.current h1')).toHaveText('To Zanarkand')
})

test('une nouvelle version attend la fin de la séance et l’accord de l’utilisateur', async ({ page }) => {
  await page.goto(url)
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.reload()
  await page.locator('.current .btn').tap()
  await startPlaying(page)

  let loads = 0
  page.on('load', () => loads++)
  isRedeployed = true
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await page.waitForFunction(async () => !!(await navigator.serviceWorker.getRegistration())?.waiting)
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()
  expect(loads, 'aucun rechargement en pleine séance').toBe(0)

  await page.getByRole('button', { name: /^Terminer la séance/ }).tap()
  await page.getByRole('button', { name: 'Retour aux morceaux' }).tap()
  await page.getByRole('button', { name: 'Mettre à jour' }).tap()
  await expect.poll(() => loads).toBe(1)
  await expect(page.locator('.current')).toBeVisible()
  await expect(page.locator('.update')).toHaveCount(0)
})

test('« Partager » depuis YouTube remplit le formulaire', async ({ page }) => {
  const share = (text: string) => page.goto(`${url}?${new URLSearchParams({ text })}`)
  await share('Regarde https://youtu.be/abcdefghijk?si=x1 sur YouTube')
  await expect(page.locator('#url')).toHaveValue(/abcdefghijk/)
  await expect(page.locator('#title')).toHaveValue(/Comptine/)
  await share('https://youtu.be/43Qx8wuQh-Y')
  await expect(page.locator('.known')).toContainText("ouvrir Tifa's Theme")
})
