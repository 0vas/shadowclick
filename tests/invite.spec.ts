import { test, expect } from '@playwright/test'
import { resolve } from 'node:path'
import { joinPage } from './join-page'
const base = 'https://shadowclick.0vas.com/'
const token = 'one-two.trycloudflare.com/' + 's'.repeat(22) + '.' + 'a'.repeat(64)

test.use({ locale: 'es-PE', viewport: { width: 360, height: 720 }, hasTouch: true })
test('The site opens the guide without forwarding old room data', async ({ page }) => {
  await page.route('**/*', (route) =>
    route.request().url() === base + 'docs/'
      ? route.fulfill({ contentType: 'text/html', body: '<title>Guide</title>' })
      : route.fulfill({ path: resolve('web/index.html'), contentType: 'text/html' }),
  )
  await page.goto(base + '#join=' + 'a'.repeat(22))
  await expect(page).toHaveURL(base + 'docs/')
  await expect(page).toHaveTitle('Guide')
})

test('mobile invitation is private until a gesture, has no sharing actions and keeps desktop access', async ({
  page,
}) => {
  const calls: string[] = []
  page.on('request', (r) => calls.push(r.url()))
  page.on('websocket', (r) => calls.push(r.url()))
  await joinPage(page, token)
  await expect(page).toHaveURL(base + 'join/')
  await expect(page.getByRole('link', { name: 'Abrir ShadowClick' })).toHaveAttribute(
    'href',
    'shadowclick://join/#' + token,
  )
  const join = page.getByRole('button', { name: 'Unirme desde el navegador' })
  await expect(join).toBeDisabled()
  await page.getByLabel('Tu nombre').fill('Lucía')
  await expect(join).toBeEnabled()
  await expect(page.getByText(/Mostrar QR|Copiar enlace/)).toHaveCount(0)
  await page.setViewportSize({ width: 430, height: 844 })
  expect(await page.locator('.pocket').evaluate((el) => el.clientWidth)).toBe(430)
  await expect(join).toBeVisible()
  expect(
    calls.every(
      (url) => url.startsWith(base + 'join/') && !url.includes(token) && !url.includes('.wasm'),
    ),
  ).toBe(true)
  expect(
    await page.evaluate(() => document.body.scrollWidth <= innerWidth && !localStorage.length),
  ).toBe(true)
})

test('LAN invitations stay desktop-only and malicious hosts never get an app link', async ({
  page,
}) => {
  await joinPage(page, token.replace('one-two.trycloudflare.com', '192.168.0.2'))
  await expect(page.getByText(/red local/)).toBeVisible()
  await expect(page.getByRole('link')).toHaveCount(1)
  await expect(page.getByLabel('Tu nombre')).toHaveCount(0)
  await page.goto(base + 'join/#evil.example.org/' + token)
  await expect(page.getByText(/incompleta/)).toBeVisible()
  await expect(page.getByRole('link')).toHaveCount(0)
})

test('alternate Internet tunnel and English mobile browser', async ({ browser }) => {
  const page = await browser.newPage({ locale: 'en-US', viewport: { width: 320, height: 568 } })
  await joinPage(page, token.replace('one-two.trycloudflare.com', 'sample.app.lhr.life'))
  await expect(page.getByRole('button', { name: 'Join in browser' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Open ShadowClick' })).toHaveCount(1)
  expect(await page.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(true)
  await page.close()
})

test('a new invitation pasted into the same tab replaces the previous room', async ({ page }) => {
  await joinPage(page, '')
  await expect(page.getByText(/incompleta/)).toBeVisible()
  await page.goto(base + 'join/#' + token)
  await expect(page.getByLabel('Tu nombre')).toBeVisible({ timeout: 2000 })
  await expect(page).toHaveURL(base + 'join/')
})

test('a restricted browser explains how to switch browsers and keeps the link accessible', async ({
  page,
}) => {
  await page.addInitScript(() => Object.defineProperty(window, 'WebAssembly', { value: undefined }))
  await joinPage(page, token)
  await expect(page.getByText(/Safari o Chrome/)).toBeVisible({ timeout: 2000 })
  await expect(page.getByRole('button', { name: 'Copiar enlace' })).toHaveCount(0)
  await expect(page.getByLabel('Tu nombre')).toHaveCount(0)
})

test('mobile settings preserve the selected back control across invitations', async ({ page }) => {
  await page.setViewportSize({width: 320, height: 568})
  await joinPage(page, token)
  const settings = page.getByRole('button', {name: 'Preferencias'})
  await settings.tap()
  const mode = page.getByLabel('Retroceder')
  await expect(mode).toHaveValue('auto')
  await mode.selectOption('button')
  await page.getByRole('button', {name: 'Listo'}).tap()
  await joinPage(page, token)
  await settings.tap()
  await expect(mode).toHaveValue('button')
  expect(await page.locator('dialog').evaluate(d => d.scrollWidth <= d.clientWidth)).toBe(true)
  expect(await page.locator('.band').evaluate(d => d.scrollWidth <= d.clientWidth)).toBe(true)
})
